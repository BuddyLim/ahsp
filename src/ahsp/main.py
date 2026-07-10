import os

from dotenv import dotenv_values
from fastapi import BackgroundTasks, FastAPI, HTTPException, Query

from ahsp.config import load_agencies
from ahsp.pipeline.graph import execute_scan
from ahsp.rotation import pick_cohort
from ahsp.settings import Settings
from ahsp.store.db import connect
from ahsp.store.repos import AgencyScanState, ProjectStore, ScanStore, UsageLedger


def _export_provider_keys() -> None:
    """Copy only the unprefixed third-party keys from .env into os.environ.

    The Tavily and Anthropic libraries read their keys straight from os.environ,
    but pydantic Settings only loads AHSP_-prefixed config — so nothing otherwise
    exports these. We deliberately skip AHSP_* here: leaking prefixed config into
    the global environment would break the hermetic settings tests. Existing env
    vars win (never overridden), so a real shell export takes precedence over .env.
    """
    for key, value in dotenv_values(".env").items():
        if value and not key.startswith("AHSP_") and key not in os.environ:
            os.environ[key] = value


def create_app(settings: Settings | None = None) -> FastAPI:
    _export_provider_keys()
    settings = settings or Settings()
    app = FastAPI(title="ahsp — SG government AI landscape scanner")
    app.state.scan_runner = execute_scan

    conn = connect(settings.db_path)
    scans = ScanStore(conn)
    projects = ProjectStore(conn)
    usage = UsageLedger(conn)
    agency_state = AgencyScanState(conn)

    @app.post("/scans", status_code=202)
    def start_scan(background_tasks: BackgroundTasks) -> dict:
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

    @app.get("/scans")
    def list_scans(status: str | None = None,
                   limit: int = Query(20, ge=1, le=100)) -> list[dict]:
        # One general endpoint covers latest (first element), "is a scan running"
        # (?status=running) and history — no special-purpose /scans/latest route.
        # ge/le are enforced here (not clamped in the repo) because SQLite reads a
        # negative LIMIT as unbounded — a silent min(limit, 100) would let
        # ?limit=-1 dump the whole table. Out-of-range input gets a 422 instead.
        return scans.list_recent(status=status, limit=limit)

    @app.get("/scans/{scan_id}")
    def get_scan(scan_id: int) -> dict:
        scan = scans.get(scan_id)
        if scan is None:
            raise HTTPException(404, "scan not found")
        return scan

    @app.get("/projects")
    def list_projects(agency: str | None = None, status: str | None = None,
                      q: str | None = None) -> list[dict]:
        return projects.list(agency=agency, status=status, q=q)

    @app.get("/projects/{project_id}")
    def get_project(project_id: int) -> dict:
        project = projects.get(project_id)
        if project is None:
            raise HTTPException(404, "project not found")
        return project

    @app.get("/usage")
    def get_usage() -> dict:
        return {"month_to_date": usage.month_to_date(),
                "monthly_limit": settings.tavily_monthly_limit,
                "budget_per_scan": settings.tavily_budget_per_scan}

    @app.get("/agencies")
    def list_agencies() -> list[dict]:
        # The seed config is the canonical agency list the scanner scopes to and
        # the UI mirrors; serve it straight from config/agencies.yaml (not the DB)
        # so the endpoint never drifts from what scans actually cover.
        return load_agencies(settings.agencies_path)

    return app


app = create_app()
