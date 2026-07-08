from ahsp.models import QueryPlan
from ahsp.pipeline.protocols import StructuredLLM
from ahsp.pipeline.state import ScanState
from ahsp.pipeline.structured import invoke_structured

TOPIC_TEMPLATES = [
    "AI initiative",
    "artificial intelligence project",
    "generative AI pilot",
    "machine learning deployment",
]

PLANNING_PROMPT = """You plan web searches to find AI projects by Singapore \
government agencies. For each agency below, produce search queries covering \
these topics: {templates}.
Use agency aliases where they make queries more natural. Include "Singapore" \
where the agency name alone is ambiguous. Return at most {max_queries} queries.

Agencies:
{agencies}
"""


def _template_queries(cohort: list[dict]) -> list[str]:
    return [f'"{agency["name"]}" {template} Singapore'
            for agency in cohort for template in TOPIC_TEMPLATES]


def plan_queries(state: ScanState, llm: StructuredLLM) -> dict:
    cohort = state.get("cohort", [])
    max_queries = len(TOPIC_TEMPLATES) * len(cohort)
    agency_lines = "\n".join(
        f'- {a["name"]} (aliases: {", ".join(a["aliases"])})' for a in cohort)
    prompt = PLANNING_PROMPT.format(
        templates=", ".join(TOPIC_TEMPLATES),
        max_queries=max_queries, agencies=agency_lines)
    try:
        plan = invoke_structured(llm.with_structured_output(QueryPlan), prompt)
        queries = plan.queries[:max_queries]
    except Exception:
        queries = []
    return {"queries": queries or _template_queries(cohort)}
