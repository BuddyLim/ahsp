from ahsp.models import MergeDecision, ProjectFinding
from ahsp.pipeline.merge import merge_projects
from ahsp.pipeline.state import ScanState
from ahsp.store.repos import DocumentStore, ProjectStore, ScanStore
from tests.fakes import FakeStructuredLLM


def finding(name="AI Triage", desc="Pilot"):
    return ProjectFinding(agency="MOH", project_name=name, status="planned",
                          description=desc, confidence=0.8)


def add_doc(conn, n):
    return DocumentStore(conn).add(url=f"https://x.sg/{n}", url_hash=f"u{n}",
                                   content_hash=f"c{n}", title="t", text="b",
                                   scan_id=None)


def test_creates_without_llm_when_no_candidates(conn):
    projects, scans = ProjectStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    llm = FakeStructuredLLM([])  # must not be consulted
    state: ScanState = {"scan_id": sid, "findings": [
        {"finding": finding(), "document_id": add_doc(conn, 1), "needs_enrichment": False}]}

    merge_projects(state, llm, projects, scans)

    scan, project = scans.get(sid), projects.get(1)
    assert scan is not None and scan["projects_created"] == 1
    assert project is not None and len(project["sources"]) == 1


def test_updates_existing_project_on_merge_decision(conn):
    projects, scans = ProjectStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    pid = projects.create(finding())
    llm = FakeStructuredLLM([MergeDecision(action="update", existing_project_id=pid)])
    state: ScanState = {"scan_id": sid, "findings": [
        {"finding": finding(desc="Expanded pilot"), "document_id": add_doc(conn, 2),
         "needs_enrichment": True}]}

    merge_projects(state, llm, projects, scans)

    got, scan = projects.get(pid), scans.get(sid)
    assert got is not None and got["summary"] == "Expanded pilot" and got["needs_enrichment"] == 1
    assert scan is not None and scan["projects_updated"] == 1


def test_canonicalization_merges_variant_agency_spellings(conn):
    projects, scans = ProjectStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    agencies = [{"name": "Ministry of Health", "aliases": ["MOH"], "homepage": ""}]

    def health_finding(agency, name="AI Triage", desc="Pilot"):
        return ProjectFinding(agency=agency, project_name=name, status="planned",
                              description=desc, confidence=0.8)

    # First finding: no candidates yet -> created without LLM (agency canonicalized).
    # Second finding (different spelling): candidates now match the canonical agency,
    # so the LLM is consulted and returns "update".
    llm = FakeStructuredLLM([MergeDecision(action="update", existing_project_id=1)])
    state: ScanState = {"scan_id": sid, "findings": [
        {"finding": health_finding("Ministry of Health (MOH)"),
         "document_id": add_doc(conn, 1), "needs_enrichment": False},
        {"finding": health_finding("Ministry of Health", desc="Expanded pilot"),
         "document_id": add_doc(conn, 2), "needs_enrichment": False},
    ]}

    merge_projects(state, llm, projects, scans, agencies=agencies)

    rows = projects.list()
    assert len(rows) == 1                                   # collapsed to one project
    assert rows[0]["agency"] == "Ministry of Health"        # stored canonical form
    got = scans.get(sid)
    assert got is not None and got["projects_created"] == 1 and got["projects_updated"] == 1
