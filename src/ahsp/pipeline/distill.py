import json

from langchain_core.tools import tool
from langgraph.prebuilt import create_react_agent

from ahsp.models import ProjectFinding
from ahsp.pipeline.state import ScanState
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore

BUDGET_EXHAUSTED_REPLY = "Search budget exhausted. Answer with what you already have."

DISTILL_PROMPT = """Extract the Singapore government AI project described in \
this article into the structured schema. Name the agency by its official name. \
Status: "announced" (officially launched/confirmed), "planned" (committed but \
not started), "speculative" (reported intent, unconfirmed). If key facts \
(agency, status, timeline) are missing, you may use the search_web tool to \
look them up — at most sparingly. Then produce the structured finding.

Title: {title}
URL: {url}

Article:
{text}
"""


class FollowupSearch:
    """Tavily follow-up tool for the distill agent, bounded per finding and per scan."""

    def __init__(self, tavily, budget: SearchBudget, max_followups: int):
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


def make_extractor(llm, followup: FollowupSearch):
    @tool
    def search_web(query: str) -> str:
        """Search the web for missing details about a government AI project."""
        return followup(query)

    agent = create_react_agent(llm, tools=[search_web],
                               response_format=ProjectFinding)

    def extract(doc: dict) -> tuple[ProjectFinding, bool]:
        followup.reset()
        prompt = DISTILL_PROMPT.format(
            title=doc["title"], url=doc["url"], text=doc["text"][:8000])
        result = agent.invoke({"messages": [("user", prompt)]})
        return result["structured_response"], followup.denied

    return extract


def distill(state: ScanState, extractor, scans: ScanStore) -> dict:
    findings = []
    for doc in state["relevant"]:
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
