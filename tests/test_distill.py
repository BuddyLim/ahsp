import json

from ahsp.models import ProjectFinding
from ahsp.pipeline.distill import FollowupSearch, distill, make_extractor
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore, UsageLedger
from tests.fakes import FakeStructuredLLM


def make_finding():
    return ProjectFinding(agency="MOH", project_name="AI Triage",
                          status="planned", description="Triage pilot",
                          confidence=0.8)


def test_followup_enforces_per_finding_cap(conn):
    sid = ScanStore(conn).create(["MOH"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=10)
    followup = FollowupSearch(lambda q: [{"url": "u", "content": "c"}],
                              budget, max_followups=1)
    assert json.loads(followup("q1")) == [{"url": "u", "content": "c"}]
    assert "exhausted" in followup("q2") and followup.denied
    followup.reset()
    assert not followup.denied


def test_followup_denies_when_scan_budget_empty(conn):
    sid = ScanStore(conn).create(["MOH"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=0)
    followup = FollowupSearch(lambda q: [], budget, max_followups=3)
    assert "exhausted" in followup("q") and followup.denied


def test_distill_collects_findings_and_flags_enrichment(conn):
    scans = ScanStore(conn)
    sid = scans.create(["MOH"])
    docs = [{"id": 1, "url": "https://a.sg/1", "title": "t1", "text": "x"},
            {"id": 2, "url": "https://a.sg/2", "title": "t2", "text": "y"},
            {"id": 3, "url": "https://a.sg/3", "title": "t3", "text": "z"}]

    def fake_extractor(doc):
        if doc["id"] == 2:
            raise RuntimeError("llm refused")
        return make_finding(), doc["id"] == 3  # doc 3 hit the budget wall

    out = distill({"scan_id": sid, "relevant": docs}, fake_extractor, scans)

    assert len(out["findings"]) == 2
    assert out["findings"][0]["document_id"] == 1
    assert out["findings"][0]["finding"].source_urls == ["https://a.sg/1"]
    assert out["findings"][0]["needs_enrichment"] is False
    assert out["findings"][1]["needs_enrichment"] is True
    scan = scans.get(sid)
    assert scan is not None
    assert scan["findings_extracted"] == 2 and len(scan["errors"]) == 1


def test_make_extractor_returns_structured_finding(conn):
    sid = ScanStore(conn).create(["MOH"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=5)
    followup = FollowupSearch(lambda q: [], budget, max_followups=1)
    llm = FakeStructuredLLM([make_finding()])

    extract = make_extractor(llm, followup)
    finding, needs_enrichment = extract(
        {"id": 1, "url": "https://a.sg/1", "title": "t", "text": "MOH AI triage pilot"})

    assert finding.project_name == "AI Triage"
    assert needs_enrichment is False
    assert len(llm.prompts[0]) > 0
