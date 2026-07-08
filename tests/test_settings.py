from tests.conftest import make_settings


def test_defaults():
    s = make_settings()
    assert s.tavily_budget_per_scan == 30
    assert s.tavily_monthly_limit == 970
    assert s.distill_max_followups == 1
    assert s.cohort_size == 5


def test_model_fallbacks():
    s = make_settings(model="anthropic:claude-sonnet-5")
    assert s.filter_model == "anthropic:claude-sonnet-5"
    assert s.distill_model == "anthropic:claude-sonnet-5"
    s2 = make_settings(model="a:b", model_filter="a:cheap")
    assert s2.filter_model == "a:cheap"
