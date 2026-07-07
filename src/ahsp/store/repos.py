import sqlite3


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
