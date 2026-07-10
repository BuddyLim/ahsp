import sqlite3
import threading
from typing import cast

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


def _open(db_path: str) -> sqlite3.Connection:
    # Default check_same_thread=True is intentional: each real connection is
    # owned by exactly one thread (see _ThreadLocalConnection), so SQLite's own
    # guard stays on as a safety net rather than being disabled.
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    # foreign_keys is a per-connection PRAGMA, so it must be re-issued for every
    # connection this proxy opens — not just once at startup.
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(SCHEMA)
    return conn


class _ThreadLocalConnection:
    """A connection handle that gives each thread its own sqlite3.Connection.

    FastAPI runs sync route handlers on a threadpool, so a single shared
    sqlite3.Connection would be driven by several threads at once. sqlite3
    Connection/Cursor objects are not safe for concurrent use even with
    check_same_thread=False — interleaved execute/fetch corrupts the cursor's
    row stream, surfacing as intermittent OperationalErrors ("Could not decode
    to UTF-8 …"), segfaults, or hangs. This handle hides that: every thread
    lazily opens and reuses its own connection to the same file, and SQLite's
    file-level locking coordinates the (rare) concurrent writes across them.

    The public surface mirrors sqlite3.Connection for the calls the repositories
    make (execute/executescript/commit/close plus attribute access), so callers
    hold it exactly as they held a raw connection before.
    """

    def __init__(self, db_path: str) -> None:
        self._db_path = db_path
        self._local = threading.local()

    def _conn(self) -> sqlite3.Connection:
        conn = getattr(self._local, "conn", None)
        if conn is None:
            conn = _open(self._db_path)
            self._local.conn = conn
        return conn

    def close(self) -> None:
        conn = getattr(self._local, "conn", None)
        if conn is not None:
            conn.close()
            # Drop the handle so a later call on this thread reopens rather than
            # reusing a closed connection.
            self._local.conn = None

    def __getattr__(self, name: str):
        # Delegate everything else (execute, executescript, commit, cursor, …)
        # to the calling thread's own connection.
        return getattr(self._conn(), name)


def connect(db_path: str) -> sqlite3.Connection:
    # Typed as sqlite3.Connection because the proxy is a drop-in for the calls
    # callers make; the cast keeps repositories annotated against the stdlib type.
    return cast(sqlite3.Connection, _ThreadLocalConnection(db_path))
