from ahsp.pipeline.dedupe import dedupe, url_hash
from ahsp.pipeline.fetch_extract import fetch_extract
from ahsp.store.repos import DocumentStore, ScanStore

HTML = "<html><body><article><p>MOH launches an AI triage pilot at polyclinics. " \
       "The pilot starts in 2027 and covers ten clinics islandwide.</p></article></body></html>"


class FakeResponse:
    def __init__(self, text):
        self.text = text

    def raise_for_status(self):
        pass


class FakeHttp:
    def get(self, url, follow_redirects=True, timeout=15.0):
        if "boom" in url:
            raise RuntimeError("timeout")
        return FakeResponse(HTML)


def test_fetch_extract_skips_seen_urls_and_failures(conn):
    docs, scans = DocumentStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    docs.add(url="https://seen.sg/a", url_hash=url_hash("https://seen.sg/a"),
             content_hash="c0", title="t", text="b", scan_id=None)

    state = {"scan_id": sid, "search_results": [
        {"url": "https://seen.sg/a", "title": "Seen"},
        {"url": "https://boom.sg/x", "title": "Boom"},
        {"url": "https://new.sg/y", "title": "New"},
    ]}
    out = fetch_extract(state, docs, scans, FakeHttp())

    assert [p["url"] for p in out["pages"]] == ["https://new.sg/y"]
    scan = scans.get(sid)
    assert scan["duplicates_skipped"] == 1 and scan["pages_fetched"] == 1
    assert any("boom.sg" in e for e in scan["errors"])


def test_dedupe_stores_new_content_only(conn):
    docs, scans = DocumentStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    page = {"url": "https://new.sg/y", "url_hash": "u9", "title": "New",
            "text": "MOH launches an AI triage pilot."}
    twin = {"url": "https://mirror.sg/y", "url_hash": "u10", "title": "Mirror",
            "text": "MOH  launches an AI triage pilot."}  # same after normalization

    out = dedupe({"scan_id": sid, "pages": [page, twin]}, docs, scans)
    assert len(out["documents"]) == 1 and "id" in out["documents"][0]
    assert scans.get(sid)["duplicates_skipped"] == 1
