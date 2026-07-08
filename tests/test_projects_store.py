from ahsp.models import ProjectFinding
from ahsp.store.repos import DocumentStore, ProjectStore


def finding(**overrides) -> ProjectFinding:
    base = ProjectFinding(agency="IMDA", project_name="GenAI Sandbox",
                          status="announced", description="Sandbox for SMEs",
                          confidence=0.9)
    return base.model_copy(update=overrides)


def test_create_list_get_with_sources(conn):
    projects, docs = ProjectStore(conn), DocumentStore(conn)
    pid = projects.create(finding(), needs_enrichment=True)
    did = docs.add(url="https://x.sg/a", url_hash="u1", content_hash="c1",
                   title="t", text="b", scan_id=None)
    projects.link_source(pid, did)
    projects.link_source(pid, did)  # idempotent

    rows = projects.list(agency="IMDA")
    assert len(rows) == 1 and rows[0]["needs_enrichment"] == 1

    assert projects.list(status="planned") == []
    assert len(projects.list(q="Sandbox")) == 1

    got = projects.get(pid)
    assert got is not None
    assert got["name"] == "GenAI Sandbox"
    assert [s["url"] for s in got["sources"]] == ["https://x.sg/a"]
    assert projects.get(9999) is None


def test_update_and_candidates(conn):
    projects = ProjectStore(conn)
    pid = projects.create(finding())
    projects.update(pid, finding(description="Expanded sandbox", status="planned"))
    got = projects.get(pid)
    assert got is not None
    assert got["summary"] == "Expanded sandbox" and got["status"] == "planned"

    cands = projects.candidates_for_agency("IMDA")
    assert cands[0]["id"] == pid and set(cands[0]) == {"id", "name", "status", "summary"}
    assert projects.candidates_for_agency("MOH") == []
