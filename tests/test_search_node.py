import pytest

from ahsp.pipeline.errors import TavilyAuthError, is_tavily_auth_error
from ahsp.pipeline.search import search
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore, UsageLedger


def test_search_respects_budget_and_dedupes(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=2)

    def fake_tavily(query):
        if query == "q2":
            raise RuntimeError("tavily 500")
        return [{"url": "https://a.sg/1", "title": "One"},
                {"url": "https://a.sg/1", "title": "Dup"}]

    out = search({"scan_id": sid, "queries": ["q1", "q2", "q3"]},
                 fake_tavily, budget, scans)

    assert out["search_results"] == [{"url": "https://a.sg/1", "title": "One"}]
    scan = scans.get(sid)
    assert scan is not None
    assert scan["queries_run"] == 2          # q3 denied by budget
    assert any("q2" in e for e in scan["errors"])


def test_auth_error_fails_scan_wholesale(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=5)

    def auth_failing_tavily(query):
        raise ValueError("Error 401: unauthorized: invalid api key")

    with pytest.raises(TavilyAuthError):
        search({"scan_id": sid, "queries": ["q1", "q2"]},
               auth_failing_tavily, budget, scans)


def test_non_auth_error_is_logged_and_skipped(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=5)

    def flaky_tavily(query):
        if query == "q1":
            raise RuntimeError("tavily 500")
        return [{"url": "https://a.sg/1", "title": "One"}]

    out = search({"scan_id": sid, "queries": ["q1", "q2"]},
                 flaky_tavily, budget, scans)
    assert out["search_results"] == [{"url": "https://a.sg/1", "title": "One"}]
    scan = scans.get(sid)
    assert scan is not None and any("q1" in e for e in scan["errors"])


def test_is_tavily_auth_error_predicate():
    assert is_tavily_auth_error(ValueError("Error 401: bad key"))
    assert is_tavily_auth_error(ValueError("Error 403: forbidden"))
    assert not is_tavily_auth_error(ValueError("Error 500: server"))
    assert not is_tavily_auth_error(RuntimeError("Error 401: not a ValueError"))
