import json
import sqlite3

from ahsp.models import ProjectFinding


class DocumentStore:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def add(self, url: str, url_hash: str, content_hash: str,
            title: str, text: str, scan_id: int | None) -> int:
        cur = self._conn.execute(
            "INSERT INTO documents (url, url_hash, content_hash, title, text, scan_id) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (url, url_hash, content_hash, title, text, scan_id),
        )
        self._conn.commit()
        row_id = cur.lastrowid
        assert row_id is not None
        return row_id

    def has_url_hash(self, url_hash: str) -> bool:
        row = self._conn.execute(
            "SELECT 1 FROM documents WHERE url_hash = ?", (url_hash,)).fetchone()
        return row is not None

    def has_content_hash(self, content_hash: str) -> bool:
        row = self._conn.execute(
            "SELECT 1 FROM documents WHERE content_hash = ?", (content_hash,)).fetchone()
        return row is not None


class ProjectStore:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def create(self, finding: ProjectFinding, needs_enrichment: bool = False) -> int:
        cur = self._conn.execute(
            "INSERT INTO projects (agency, name, status, summary, timeline, "
            "budget_mentioned, needs_enrichment, confidence) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (finding.agency, finding.project_name, finding.status,
             finding.description, finding.timeline, finding.budget_mentioned,
             int(needs_enrichment), finding.confidence),
        )
        self._conn.commit()
        row_id = cur.lastrowid
        assert row_id is not None
        return row_id

    def update(self, project_id: int, finding: ProjectFinding,
               needs_enrichment: bool = False) -> None:
        self._conn.execute(
            "UPDATE projects SET name = ?, status = ?, summary = ?, timeline = ?, "
            "budget_mentioned = ?, needs_enrichment = ?, confidence = ?, "
            "last_updated = datetime('now') WHERE id = ?",
            (finding.project_name, finding.status, finding.description,
             finding.timeline, finding.budget_mentioned, int(needs_enrichment),
             finding.confidence, project_id),
        )
        self._conn.commit()

    def link_source(self, project_id: int, document_id: int) -> None:
        self._conn.execute(
            "INSERT OR IGNORE INTO project_sources (project_id, document_id) VALUES (?, ?)",
            (project_id, document_id),
        )
        self._conn.commit()

    def candidates_for_agency(self, agency: str) -> list[dict]:
        rows = self._conn.execute(
            "SELECT id, name, status, summary FROM projects WHERE agency = ?",
            (agency,),
        ).fetchall()
        return [dict(r) for r in rows]

    def list(self, agency: str | None = None, status: str | None = None,
             q: str | None = None) -> list[dict]:
        clauses, params = [], []
        if agency:
            clauses.append("agency = ?"); params.append(agency)
        if status:
            clauses.append("status = ?"); params.append(status)
        if q:
            clauses.append("(name LIKE ? OR summary LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%"])
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        rows = self._conn.execute(
            f"SELECT * FROM projects {where} ORDER BY last_updated DESC", params
        ).fetchall()
        return [dict(r) for r in rows]

    def get(self, project_id: int) -> dict | None:
        row = self._conn.execute(
            "SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if row is None:
            return None
        sources = self._conn.execute(
            "SELECT d.id, d.url, d.title FROM documents d "
            "JOIN project_sources ps ON ps.document_id = d.id "
            "WHERE ps.project_id = ?",
            (project_id,),
        ).fetchall()
        return {**dict(row), "sources": [dict(s) for s in sources]}


SCAN_COUNTERS = {"queries_run", "pages_fetched", "duplicates_skipped",
                 "findings_extracted", "projects_created", "projects_updated"}


class ScanStore:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def create(self, cohort: list[str]) -> int:
        cur = self._conn.execute(
            "INSERT INTO scans (cohort) VALUES (?)", (json.dumps(cohort),))
        self._conn.commit()
        row_id = cur.lastrowid
        assert row_id is not None
        return row_id

    def get(self, scan_id: int) -> dict | None:
        row = self._conn.execute(
            "SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone()
        if row is None:
            return None
        scan = dict(row)
        scan["cohort"] = json.loads(scan["cohort"])
        scan["errors"] = json.loads(scan["errors"])
        return scan

    def list_recent(self, status: str | None, limit: int) -> list[dict]:
        # Same row shape as get() — cohort/errors are JSON-decoded per row — so a
        # client can treat the first element as the latest scan without a second call.
        clauses, params = [], []
        if status:
            clauses.append("status = ?"); params.append(status)
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        params.append(limit)
        rows = self._conn.execute(
            # id tiebreaks within a started_at second (default is second-precision),
            # so newest-first is deterministic even for scans started back-to-back.
            f"SELECT * FROM scans {where} ORDER BY started_at DESC, id DESC LIMIT ?", params
        ).fetchall()
        scans = []
        for row in rows:
            scan = dict(row)
            scan["cohort"] = json.loads(scan["cohort"])
            scan["errors"] = json.loads(scan["errors"])
            scans.append(scan)
        return scans

    def any_running(self) -> bool:
        row = self._conn.execute(
            "SELECT 1 FROM scans WHERE status = 'running' LIMIT 1").fetchone()
        return row is not None

    def increment(self, scan_id: int, counter: str) -> None:
        if counter not in SCAN_COUNTERS:
            raise ValueError(f"unknown scan counter: {counter}")
        self._conn.execute(
            f"UPDATE scans SET {counter} = {counter} + 1 WHERE id = ?", (scan_id,))
        self._conn.commit()

    def add_error(self, scan_id: int, message: str) -> None:
        self._conn.execute(
            "UPDATE scans SET errors = json_insert(errors, '$[#]', ?) WHERE id = ?",
            (message, scan_id),
        )
        self._conn.commit()

    def finish(self, scan_id: int, status: str) -> None:
        self._conn.execute(
            "UPDATE scans SET status = ?, finished_at = datetime('now') WHERE id = ?",
            (status, scan_id),
        )
        self._conn.commit()


class UsageLedger:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def record(self, scan_id: int | None, query: str, credits: int = 1) -> None:
        self._conn.execute(
            "INSERT INTO search_usage (scan_id, query, credits) VALUES (?, ?, ?)",
            (scan_id, query, credits),
        )
        self._conn.commit()

    def month_to_date(self) -> int:
        row = self._conn.execute(
            "SELECT COALESCE(SUM(credits), 0) AS total FROM search_usage "
            "WHERE strftime('%Y-%m', used_at) = strftime('%Y-%m', 'now')"
        ).fetchone()
        return row["total"]


class AgencyScanState:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def last_scanned(self) -> dict[str, str]:
        rows = self._conn.execute(
            "SELECT agency, last_scanned_at FROM agency_scan_state").fetchall()
        return {r["agency"]: r["last_scanned_at"] for r in rows}

    def mark_scanned(self, agencies: list[str]) -> None:
        for agency in agencies:
            self._conn.execute(
                "INSERT INTO agency_scan_state (agency, last_scanned_at) "
                "VALUES (?, datetime('now')) "
                "ON CONFLICT(agency) DO UPDATE SET last_scanned_at = datetime('now')",
                (agency,),
            )
        self._conn.commit()
