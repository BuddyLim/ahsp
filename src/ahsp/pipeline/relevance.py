from ahsp.models import RelevanceVerdict
from ahsp.pipeline.protocols import StructuredLLM
from ahsp.pipeline.state import ScanState
from ahsp.pipeline.structured import invoke_structured
from ahsp.store.repos import ScanStore

RELEVANCE_PROMPT = """Does this article describe an AI / machine learning \
project, pilot, initiative, or plan by a Singapore government ministry or \
agency? Announcements, planned projects, and credible reports of upcoming \
work all count. Generic AI commentary, private-sector-only news, and \
non-Singapore stories do not.

Title: {title}

Article:
{text}
"""


def relevance_filter(state: ScanState, llm: StructuredLLM, scans: ScanStore) -> dict:
    classifier = llm.with_structured_output(RelevanceVerdict)
    relevant = []
    for doc in state.get("documents", []):
        prompt = RELEVANCE_PROMPT.format(title=doc["title"], text=doc["text"][:4000])
        try:
            verdict = invoke_structured(classifier, prompt)
        except Exception as exc:
            scans.add_error(state["scan_id"],
                            f"relevance check failed: {doc['url']}: {exc}")
            continue
        if verdict.is_relevant:
            relevant.append(doc)
    return {"relevant": relevant}
