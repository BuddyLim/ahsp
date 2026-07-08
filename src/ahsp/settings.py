from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # env_file loads AHSP_-prefixed config straight into this model — hermetically,
    # not via os.environ, so unit tests stay isolated by passing _env_file=None. The
    # unprefixed provider keys (TAVILY_API_KEY, ANTHROPIC_API_KEY) are NOT read here;
    # main.create_app() puts only those into os.environ for the Tavily/Anthropic
    # libraries. No overlap: AHSP_ config is read once here, provider keys once there.
    model_config = SettingsConfigDict(env_prefix="AHSP_", env_file=".env", extra="ignore")

    model: str = "anthropic:claude-sonnet-5"
    model_filter: str = ""
    model_distill: str = ""
    tavily_api_key: str = ""
    tavily_budget_per_scan: int = 30
    tavily_monthly_limit: int = 970
    distill_max_followups: int = 1
    cohort_size: int = 5
    db_path: str = "ahsp.db"
    agencies_path: str = "config/agencies.yaml"

    @property
    def filter_model(self) -> str:
        return self.model_filter or self.model

    @property
    def distill_model(self) -> str:
        return self.model_distill or self.model
