from ahsp.pipeline.dedupe import content_hash, normalize_url, url_hash


def test_normalize_strips_tracking_and_case():
    assert normalize_url("HTTPS://WWW.Imda.Gov.SG/News/?utm_source=x&fbclid=1") == \
        "https://www.imda.gov.sg/News"
    assert normalize_url("https://a.sg/p?b=2&a=1#frag") == "https://a.sg/p?a=1&b=2"


def test_url_hash_matches_normalized_equivalents():
    assert url_hash("https://a.sg/p/?utm_medium=m") == url_hash("https://a.sg/p")


def test_content_hash_ignores_whitespace_differences():
    assert content_hash("hello  world\n") == content_hash("hello world")
    assert content_hash("hello world") != content_hash("hello mars")
