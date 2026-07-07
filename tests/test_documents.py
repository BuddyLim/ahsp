from ahsp.store.repos import DocumentStore


def test_add_and_dedupe_lookups(conn):
    docs = DocumentStore(conn)
    doc_id = docs.add(url="https://a.gov.sg/x", url_hash="u1",
                      content_hash="c1", title="t", text="body", scan_id=None)
    assert isinstance(doc_id, int)
    assert docs.has_url_hash("u1") and not docs.has_url_hash("u2")
    assert docs.has_content_hash("c1") and not docs.has_content_hash("c2")
