import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    status TEXT NOT NULL DEFAULT 'running'
        CHECK (status IN ('running', 'completed', 'failed')),
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at TEXT,
    cohort TEXT NOT NULL,
    queries_run INTEGER NOT NULL DEFAULT 0,
    pages_fetched INTEGER NOT NULL DEFAULT 0,
    duplicates_skipped INTEGER NOT NULL DEFAULT 0,
    findings_extracted INTEGER NOT NULL DEFAULT 0,
    projects_created INTEGER NOT NULL DEFAULT 0,
    projects_updated INTEGER NOT NULL DEFAULT 0,
    errors TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL,
    url_hash TEXT NOT NULL UNIQUE,
    content_hash TEXT NOT NULL,
    title TEXT,
    text TEXT NOT NULL,
    fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
    scan_id INTEGER REFERENCES scans(id)
);
CREATE INDEX IF NOT EXISTS idx_documents_content_hash ON documents(content_hash);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agency TEXT NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL
        CHECK (status IN ('announced', 'planned', 'speculative')),
    summary TEXT NOT NULL,
    timeline TEXT,
    budget_mentioned TEXT,
    needs_enrichment INTEGER NOT NULL DEFAULT 0,
    confidence REAL NOT NULL,
    first_seen TEXT NOT NULL DEFAULT (datetime('now')),
    last_updated TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS project_sources (
    project_id INTEGER NOT NULL REFERENCES projects(id),
    document_id INTEGER NOT NULL REFERENCES documents(id),
    PRIMARY KEY (project_id, document_id)
);

CREATE TABLE IF NOT EXISTS agency_scan_state (
    agency TEXT PRIMARY KEY,
    last_scanned_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS search_usage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id INTEGER REFERENCES scans(id),
    query TEXT NOT NULL,
    credits INTEGER NOT NULL DEFAULT 1,
    used_at TEXT NOT NULL DEFAULT (datetime('now'))
);
"""


def connect(db_path: str) -> sqlite3.Connection:
    # check_same_thread=False lets FastAPI's threadpool handlers share this
    # connection. Each store method is a single execute+commit, but compound
    # check-then-write flows are NOT atomic across threads — see the TOCTOU
    # TODO in main.py's start_scan.
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(SCHEMA)
    return conn
