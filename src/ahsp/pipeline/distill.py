import json

from ahsp.models import ProjectFinding
from ahsp.pipeline.protocols import Extractor, StructuredLLM, TavilySearch
from ahsp.pipeline.state import ScanState
from ahsp.pipeline.structured import invoke_structured
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore

BUDGET_EXHAUSTED_REPLY = "Search budget exhausted. Answer with what you already have."

DISTILL_PROMPT = """Extract the Singapore government AI project described in \
this article into the structured schema. Name the agency by its official name. \
Status: "announced" (officially launched/confirmed), "planned" (committed but \
not started), "speculative" (reported intent, unconfirmed). Base the finding \
only on the article below; if a field is unknown, leave it null or empty.

Title: {title}
URL: {url}

Article:
{text}
"""


class FollowupSearch:
    """Tavily follow-up tool for the distill agent, bounded per finding and per scan."""

    def __init__(self, tavily: TavilySearch, budget: SearchBudget, max_followups: int):
        self._tavily = tavily
        self._budget = budget
        self._max_followups = max_followups
        self.calls = 0
        self.denied = False

    def reset(self) -> None:
        self.calls = 0
        self.denied = False

    def __call__(self, query: str) -> str:
        if self.calls >= self._max_followups or not self._budget.spend(query):
            self.denied = True
            return BUDGET_EXHAUSTED_REPLY
        self.calls += 1
        return json.dumps(self._tavily(query))


def make_extractor(llm: StructuredLLM, followup: FollowupSearch) -> Extractor:
    # Structured extraction via with_structured_output (function-calling) — the
    # prefill-free path plan_queries/relevance_filter use. create_react_agent's
    # response_format path prefilled an assistant message, which Claude 4.6+
    # rejects. Consequence: the bounded follow-up search tool is not wired in,
    # so needs_enrichment is always False.
    # TODO: reintroduce bounded follow-up search without assistant prefill if
    # enrichment flagging is needed again.
    structured = llm.with_structured_output(ProjectFinding)

    def extract(doc: dict) -> tuple[ProjectFinding, bool]:
        followup.reset()
        prompt = DISTILL_PROMPT.format(
            title=doc["title"], url=doc["url"], text=doc["text"][:8000])
        finding = invoke_structured(structured, prompt)
        return finding, followup.denied

    return extract


def distill(state: ScanState, extractor: Extractor, scans: ScanStore) -> dict:
    findings = []
    for doc in state.get("relevant", []):
        try:
            finding, needs_enrichment = extractor(doc)
        except Exception as exc:
            scans.add_error(state["scan_id"], f"distill failed: {doc['url']}: {exc}")
            continue
        finding.source_urls = [doc["url"]]
        findings.append({"finding": finding, "document_id": doc["id"],
                         "needs_enrichment": needs_enrichment})
        scans.increment(state["scan_id"], "findings_extracted")
    return {"findings": findings}
