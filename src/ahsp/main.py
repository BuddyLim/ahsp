from fastapi import BackgroundTasks, FastAPI, HTTPException

from ahsp.config import load_agencies
from ahsp.pipeline.graph import execute_scan
from ahsp.rotation import pick_cohort
from ahsp.settings import Settings
from ahsp.store.db import connect
from ahsp.store.repos import AgencyScanState, ProjectStore, ScanStore, UsageLedger


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    app = FastAPI(title="ahsp — SG government AI landscape scanner")
    app.state.scan_runner = execute_scan

    conn = connect(settings.db_path)
    scans = ScanStore(conn)
    projects = ProjectStore(conn)
    usage = UsageLedger(conn)
    agency_state = AgencyScanState(conn)

    @app.post("/scans", status_code=202)
    def start_scan(background_tasks: BackgroundTasks):
        # TODO: single-flight guard has a TOCTOU race — the any_running() check
        # and scans.create() below are separate statements, so two near-simultaneous
        # requests can both pass this check and start two scans. Harmless while the
        # connection was thread-affined (a concurrent request crashed instead), but
        # check_same_thread=False (see store/db.py) makes the window reachable. Close
        # it with a BEGIN IMMEDIATE transaction or an app-level lock before exposing
        # this to concurrent clients.
        if scans.any_running():
            raise HTTPException(409, "a scan is already running")
        if usage.month_to_date() + settings.tavily_budget_per_scan > settings.tavily_monthly_limit:
            raise HTTPException(409, "monthly search budget exhausted")
        cohort = pick_cohort(load_agencies(settings.agencies_path),
                             agency_state, settings.cohort_size)
        scan_id = scans.create([a["name"] for a in cohort])
        background_tasks.add_task(app.state.scan_runner, scan_id, cohort, settings)
        return {"id": scan_id, "status": "running",
                "cohort": [a["name"] for a in cohort]}

    @app.get("/scans/{scan_id}")
    def get_scan(scan_id: int):
        scan = scans.get(scan_id)
        if scan is None:
            raise HTTPException(404, "scan not found")
        return scan

    @app.get("/projects")
    def list_projects(agency: str | None = None, status: str | None = None,
                      q: str | None = None):
        return projects.list(agency=agency, status=status, q=q)

    @app.get("/projects/{project_id}")
    def get_project(project_id: int):
        project = projects.get(project_id)
        if project is None:
            raise HTTPException(404, "project not found")
        return project

    @app.get("/usage")
    def get_usage():
        return {"month_to_date": usage.month_to_date(),
                "monthly_limit": settings.tavily_monthly_limit,
                "budget_per_scan": settings.tavily_budget_per_scan}

    return app


app = create_app()
