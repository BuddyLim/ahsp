from io import BytesIO
from urllib.parse import urlsplit

import trafilatura
from pypdf import PdfReader

from ahsp.pipeline.dedupe import url_hash
from ahsp.pipeline.protocols import HttpClient
from ahsp.pipeline.state import ScanState
from ahsp.store.repos import DocumentStore, ScanStore

# Hosts that never yield extractable article text (video / JS-rendered social).
UNSUPPORTED_HOSTS = ("youtube.com", "youtu.be", "facebook.com", "m.facebook.com", "fb.com")


def _is_unsupported(url: str) -> bool:
    host = (urlsplit(url).hostname or "").lower()
    return any(host == h or host.endswith("." + h) for h in UNSUPPORTED_HOSTS)


def _looks_like_pdf(url: str, content_type: str) -> bool:
    if "application/pdf" in content_type.lower():
        return True
    return urlsplit(url).path.lower().endswith(".pdf")


def _extract_pdf(content: bytes) -> str:
    reader = PdfReader(BytesIO(content))
    return "\n".join((page.extract_text() or "") for page in reader.pages).strip()


def fetch_extract(state: ScanState, documents: DocumentStore,
                  scans: ScanStore, http: HttpClient) -> dict:
    pages = []
    for result in state.get("search_results", []):
        url = result["url"]
        hashed = url_hash(url)
        if documents.has_url_hash(hashed):
            scans.increment(state["scan_id"], "duplicates_skipped")
            continue
        if _is_unsupported(url):
            scans.add_error(state["scan_id"], f"skipped unsupported source: {url}")
            continue
        try:
            resp = http.get(url, follow_redirects=True, timeout=15.0)
            resp.raise_for_status()
            if _looks_like_pdf(url, resp.headers.get("content-type", "")):
                text = _extract_pdf(resp.content)
            else:
                text = trafilatura.extract(resp.text)
        except Exception as exc:
            scans.add_error(state["scan_id"], f"fetch failed: {url}: {exc}")
            continue
        if not text:
            scans.add_error(state["scan_id"], f"extraction empty: {url}")
            continue
        scans.increment(state["scan_id"], "pages_fetched")
        pages.append({"url": url, "url_hash": hashed,
                      "title": result["title"], "text": text})
    return {"pages": pages}
