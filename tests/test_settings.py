from ahsp.settings import Settings


def test_defaults():
    s = Settings(_env_file=None)
    assert s.tavily_budget_per_scan == 30
    assert s.tavily_monthly_limit == 970
    assert s.distill_max_followups == 1
    assert s.cohort_size == 5


def test_model_fallbacks():
    s = Settings(_env_file=None, model="anthropic:claude-sonnet-5")
    assert s.filter_model == "anthropic:claude-sonnet-5"
    assert s.distill_model == "anthropic:claude-sonnet-5"
    s2 = Settings(_env_file=None, model="a:b", model_filter="a:cheap")
    assert s2.filter_model == "a:cheap"
