from typing import Literal

from pydantic import BaseModel, Field

ProjectStatus = Literal["announced", "planned", "speculative"]


class ProjectFinding(BaseModel):
    agency: str
    project_name: str
    status: ProjectStatus
    description: str
    timeline: str | None = None
    budget_mentioned: str | None = None
    confidence: float = Field(ge=0.0, le=1.0)
    source_urls: list[str] = Field(default_factory=list)


class RelevanceVerdict(BaseModel):
    is_relevant: bool
    reason: str


class MergeDecision(BaseModel):
    action: Literal["create", "update"]
    existing_project_id: int | None = None


class QueryPlan(BaseModel):
    queries: list[str]
