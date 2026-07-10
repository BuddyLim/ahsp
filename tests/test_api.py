import pytest
from fastapi.testclient import TestClient

from ahsp.main import create_app
from ahsp.models import ProjectFinding
from ahsp.store.db import connect
from ahsp.store.repos import DocumentStore, ProjectStore, ScanStore, UsageLedger
from tests.conftest import make_settings


@pytest.fixture
def client(tmp_path):
    settings = make_settings(db_path=str(tmp_path / "api.db"),
                             agencies_path="config/agencies.yaml")

    def stub_runner(scan_id, cohort, run_settings):
        conn = connect(run_settings.db_path)
        projects = ProjectStore(conn)
        docs = DocumentStore(conn)
        pid = projects.create(ProjectFinding(
            agency=cohort[0]["name"], project_name="AI Triage", status="planned",
            description="Pilot", confidence=0.9))
        did = docs.add(url="https://x.sg/1", url_hash="u1", content_hash="c1",
                       title="t", text="b", scan_id=scan_id)
        projects.link_source(pid, did)
        ScanStore(conn).finish(scan_id, "completed")
        conn.close()

    app = create_app(settings)
    app.state.scan_runner = stub_runner
    return TestClient(app)


def test_scan_to_projects_flow(client):
    started = client.post("/scans")
    assert started.status_code == 202
    scan_id = started.json()["id"]
    assert len(started.json()["cohort"]) == 5

    scan = client.get(f"/scans/{scan_id}").json()
    assert scan["status"] == "completed"

    projects = client.get("/projects").json()
    assert len(projects) == 1 and projects[0]["name"] == "AI Triage"
    assert client.get("/projects", params={"status": "announced"}).json() == []

    detail = client.get(f"/projects/{projects[0]['id']}").json()
    assert detail["sources"][0]["url"] == "https://x.sg/1"

    usage = client.get("/usage").json()
    assert usage["monthly_limit"] == 970

    assert client.get("/scans/999").status_code == 404
    assert client.get("/projects/999").status_code == 404


def _complete_runner(scan_id, cohort, run_settings):
    """Mark a scan completed without inserting documents.

    The default `client` stub writes a fixed-hash document and so can only run
    once; these list tests need several scans, so they finish without side effects.
    """
    conn = connect(run_settings.db_path)
    ScanStore(conn).finish(scan_id, "completed")
    conn.close()


def test_list_scans_returns_empty_when_none(client):
    assert client.get("/scans").json() == []


def test_list_scans_returns_scans_newest_first(client):
    client.app.state.scan_runner = _complete_runner
    first = client.post("/scans").json()["id"]
    second = client.post("/scans").json()["id"]

    listed = client.get("/scans").json()
    assert [s["id"] for s in listed] == [second, first]
    # Same shape as GET /scans/{id}: cohort/errors are JSON-decoded, not strings.
    assert isinstance(listed[0]["cohort"], list)
    assert isinstance(listed[0]["errors"], list)


def test_list_scans_filters_by_status(client):
    def hang_runner(scan_id, cohort, run_settings):
        pass  # leaves the scan in 'running'

    client.app.state.scan_runner = _complete_runner
    completed_id = client.post("/scans").json()["id"]
    client.app.state.scan_runner = hang_runner
    running_id = client.post("/scans").json()["id"]

    running = client.get("/scans", params={"status": "running"}).json()
    assert [s["id"] for s in running] == [running_id]
    completed = client.get("/scans", params={"status": "completed"}).json()
    assert [s["id"] for s in completed] == [completed_id]


def test_list_scans_caps_rows_to_limit(client):
    client.app.state.scan_runner = _complete_runner
    for _ in range(3):
        client.post("/scans")
    assert len(client.get("/scans", params={"limit": 2}).json()) == 2


def test_list_scans_rejects_out_of_range_limit(client):
    # A negative limit must not slip through — SQLite treats LIMIT -1 as unbounded,
    # so silently clamping only the upper end would dump the whole table.
    assert client.get("/scans", params={"limit": -1}).status_code == 422
    assert client.get("/scans", params={"limit": 0}).status_code == 422
    assert client.get("/scans", params={"limit": 101}).status_code == 422


def test_scan_refused_when_one_running(client):
    def hang_runner(scan_id, cohort, run_settings):
        pass  # leaves the scan in 'running'

    client.app.state.scan_runner = hang_runner
    assert client.post("/scans").status_code == 202
    refused = client.post("/scans")
    assert refused.status_code == 409
    assert refused.json()["detail"] == "a scan is already running"


def test_scan_refused_when_monthly_budget_exhausted(tmp_path):
    settings = make_settings(db_path=str(tmp_path / "b.db"),
                             agencies_path="config/agencies.yaml",
                             tavily_monthly_limit=10, tavily_budget_per_scan=30)
    app = create_app(settings)
    client = TestClient(app)
    refused = client.post("/scans")
    assert refused.status_code == 409
    assert refused.json()["detail"] == "monthly search budget exhausted"


def test_list_agencies_returns_full_seed(client):
    listed = client.get("/agencies")
    assert listed.status_code == 200
    agencies = listed.json()
    # The canonical seed carries all 15 tracked agencies, in config order.
    assert len(agencies) == 15
    for agency in agencies:
        assert set(agency.keys()) == {"name", "aliases", "homepage"}
        assert isinstance(agency["name"], str)
        assert isinstance(agency["aliases"], list)
        assert isinstance(agency["homepage"], str)


def test_usage_reflects_ledger(tmp_path):
    settings = make_settings(db_path=str(tmp_path / "u.db"),
                             agencies_path="config/agencies.yaml")
    app = create_app(settings)
    client = TestClient(app)
    ledger_conn = connect(settings.db_path)
    UsageLedger(ledger_conn).record(None, "q", credits=7)
    assert client.get("/usage").json()["month_to_date"] == 7
