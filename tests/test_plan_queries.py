import pytest

from ahsp.models import QueryPlan
from ahsp.pipeline.plan_queries import TOPIC_TEMPLATES, plan_queries
from ahsp.pipeline.structured import invoke_structured
from tests.fakes import FakeStructuredLLM

COHORT = [{"name": "IMDA", "aliases": ["IMDA"], "homepage": ""},
          {"name": "MOH", "aliases": ["MOH"], "homepage": ""}]


def test_uses_llm_query_plan():
    llm = FakeStructuredLLM([QueryPlan(queries=["IMDA generative AI pilot"])])
    out = plan_queries({"scan_id": 0, "cohort": COHORT}, llm)
    assert out["queries"] == ["IMDA generative AI pilot"]


def test_falls_back_to_templates_when_llm_fails():
    llm = FakeStructuredLLM([RuntimeError("boom"), RuntimeError("boom")])
    out = plan_queries({"scan_id": 0, "cohort": COHORT}, llm)
    assert len(out["queries"]) == len(COHORT) * len(TOPIC_TEMPLATES)
    assert any("IMDA" in q for q in out["queries"])


def test_invoke_structured_retries_once():
    llm = FakeStructuredLLM([RuntimeError("flaky"), QueryPlan(queries=["q"])])
    plan = invoke_structured(llm, "prompt")
    assert plan.queries == ["q"]
    llm2 = FakeStructuredLLM([RuntimeError("a"), RuntimeError("b")])
    with pytest.raises(RuntimeError):
        invoke_structured(llm2, "prompt")
