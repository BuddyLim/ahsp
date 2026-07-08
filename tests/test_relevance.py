from ahsp.models import RelevanceVerdict
from ahsp.pipeline.relevance import relevance_filter
from ahsp.store.repos import ScanStore
from tests.fakes import FakeStructuredLLM


def docs(n):
    return [{"id": i, "url": f"https://x.sg/{i}", "title": f"d{i}", "text": "t" * 5000}
            for i in range(n)]


def test_keeps_only_relevant_documents(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA"])
    llm = FakeStructuredLLM([
        RelevanceVerdict(is_relevant=True, reason="AI project"),
        RelevanceVerdict(is_relevant=False, reason="unrelated"),
        RuntimeError("parse fail"), RuntimeError("parse fail"),  # doc 2: fails twice
    ])
    out = relevance_filter({"scan_id": sid, "documents": docs(3)}, llm, scans)

    assert [d["id"] for d in out["relevant"]] == [0]
    scan = scans.get(sid)
    assert scan is not None and len(scan["errors"]) == 1
    assert len(llm.prompts[0]) < 4500  # text truncated
