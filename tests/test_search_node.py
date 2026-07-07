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
    assert scan["queries_run"] == 2          # q3 denied by budget
    assert any("q2" in e for e in scan["errors"])
