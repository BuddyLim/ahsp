import hashlib
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

TRACKING_PARAM_PREFIXES = ("utm_",)
TRACKING_PARAMS = {"fbclid", "gclid", "mc_cid", "mc_eid", "ref"}


def normalize_url(url: str) -> str:
    parts = urlsplit(url.strip())
    query_pairs = sorted(
        (k, v) for k, v in parse_qsl(parts.query)
        if k not in TRACKING_PARAMS and not k.startswith(TRACKING_PARAM_PREFIXES)
    )
    path = parts.path.rstrip("/")
    return urlunsplit((
        parts.scheme.lower(), parts.netloc.lower(), path,
        urlencode(query_pairs), "",
    ))


def url_hash(url: str) -> str:
    return hashlib.sha256(normalize_url(url).encode()).hexdigest()


def content_hash(text: str) -> str:
    normalized = " ".join(text.split())
    return hashlib.sha256(normalized.encode()).hexdigest()


def dedupe(state, documents, scans) -> dict:
    stored = []
    for page in state["pages"]:
        hashed = content_hash(page["text"])
        if documents.has_content_hash(hashed):
            scans.increment(state["scan_id"], "duplicates_skipped")
            continue
        doc_id = documents.add(
            url=page["url"], url_hash=page["url_hash"], content_hash=hashed,
            title=page["title"], text=page["text"], scan_id=state["scan_id"],
        )
        stored.append({**page, "id": doc_id})
    return {"documents": stored}
