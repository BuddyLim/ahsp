import trafilatura

from ahsp.pipeline.dedupe import url_hash
from ahsp.pipeline.state import ScanState
from ahsp.store.repos import DocumentStore, ScanStore


def fetch_extract(state: ScanState, documents: DocumentStore,
                  scans: ScanStore, http) -> dict:
    pages = []
    for result in state["search_results"]:
        hashed = url_hash(result["url"])
        if documents.has_url_hash(hashed):
            scans.increment(state["scan_id"], "duplicates_skipped")
            continue
        try:
            resp = http.get(result["url"], follow_redirects=True, timeout=15.0)
            resp.raise_for_status()
            text = trafilatura.extract(resp.text)
        except Exception as exc:
            scans.add_error(state["scan_id"], f"fetch failed: {result['url']}: {exc}")
            continue
        if not text:
            scans.add_error(state["scan_id"], f"extraction empty: {result['url']}")
            continue
        scans.increment(state["scan_id"], "pages_fetched")
        pages.append({"url": result["url"], "url_hash": hashed,
                      "title": result["title"], "text": text})
    return {"pages": pages}
