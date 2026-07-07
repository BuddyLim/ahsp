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
        return cur.lastrowid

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
        return cur.lastrowid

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
