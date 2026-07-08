from ahsp.pipeline.dedupe import dedupe, url_hash
from ahsp.pipeline.fetch_extract import fetch_extract
from ahsp.pipeline.state import ScanState
from ahsp.store.repos import DocumentStore, ScanStore

HTML = "<html><body><article><p>MOH launches an AI triage pilot at polyclinics. " \
       "The pilot starts in 2027 and covers ten clinics islandwide.</p></article></body></html>"


class FakeResponse:
    def __init__(self, text, content: bytes = b"", headers: dict | None = None):
        self.text = text
        self.content = content
        self.headers = headers or {}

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

    state: ScanState = {"scan_id": sid, "search_results": [
        {"url": "https://seen.sg/a", "title": "Seen"},
        {"url": "https://boom.sg/x", "title": "Boom"},
        {"url": "https://new.sg/y", "title": "New"},
    ]}
    out = fetch_extract(state, docs, scans, FakeHttp())

    assert [p["url"] for p in out["pages"]] == ["https://new.sg/y"]
    scan = scans.get(sid)
    assert scan is not None
    assert scan["duplicates_skipped"] == 1 and scan["pages_fetched"] == 1
    assert any("boom.sg" in e for e in scan["errors"])


def test_fetch_extract_skips_unsupported_hosts(conn):
    docs, scans = DocumentStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])

    class BoomIfCalled:
        def get(self, *a, **k):
            raise AssertionError("should not fetch a skipped host")

    state: ScanState = {"scan_id": sid, "search_results": [
        {"url": "https://www.youtube.com/watch?v=x", "title": "vid"},
        {"url": "https://www.facebook.com/SmartNationSG", "title": "fb"},
    ]}
    out = fetch_extract(state, docs, scans, BoomIfCalled())
    assert out["pages"] == []
    scan = scans.get(sid)
    assert scan is not None
    errs = scan["errors"]
    assert len(errs) == 2 and all(e.startswith("skipped unsupported source:") for e in errs)


def test_fetch_extract_routes_pdf_through_pdf_extractor(conn, monkeypatch):
    from ahsp.pipeline import fetch_extract as fe
    monkeypatch.setattr(fe, "_extract_pdf", lambda content: "MOH AI healthcare whitepaper text")
    docs, scans = DocumentStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])

    class PdfHttp:
        def get(self, url, follow_redirects=True, timeout=15.0):
            return FakeResponse(text="", content=b"%PDF-1.4 ...",
                                headers={"content-type": "application/pdf"})

    out = fe.fetch_extract(
        {"scan_id": sid, "search_results": [
            {"url": "https://a.gov.sg/paper.pdf", "title": "Paper"}]},
        docs, scans, PdfHttp())
    assert [p["text"] for p in out["pages"]] == ["MOH AI healthcare whitepaper text"]
    scan = scans.get(sid)
    assert scan is not None and scan["pages_fetched"] == 1


def test_dedupe_stores_new_content_only(conn):
    docs, scans = DocumentStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    page = {"url": "https://new.sg/y", "url_hash": "u9", "title": "New",
            "text": "MOH launches an AI triage pilot."}
    twin = {"url": "https://mirror.sg/y", "url_hash": "u10", "title": "Mirror",
            "text": "MOH  launches an AI triage pilot."}  # same after normalization

    out = dedupe({"scan_id": sid, "pages": [page, twin]}, docs, scans)
    assert len(out["documents"]) == 1 and "id" in out["documents"][0]
    scan = scans.get(sid)
    assert scan is not None and scan["duplicates_skipped"] == 1
