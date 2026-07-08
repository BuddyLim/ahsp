import pytest
from pydantic import ValidationError

from ahsp.models import MergeDecision, ProjectFinding


def test_finding_validates_status_and_confidence():
    f = ProjectFinding(
        agency="IMDA", project_name="GenAI Sandbox", status="announced",
        description="Sandbox for SMEs", confidence=0.9,
    )
    assert f.timeline is None and f.source_urls == []
    with pytest.raises(ValidationError):
        ProjectFinding(agency="IMDA", project_name="x", status="rumoured",  # type: ignore[arg-type]  # invalid on purpose
                       description="x", confidence=0.5)
    with pytest.raises(ValidationError):
        ProjectFinding(agency="IMDA", project_name="x", status="planned",
                       description="x", confidence=1.5)


def test_merge_decision_defaults():
    assert MergeDecision(action="create").existing_project_id is None
