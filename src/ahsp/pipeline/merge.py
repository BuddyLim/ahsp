import json

from ahsp.config import canonicalize_agency
from ahsp.models import MergeDecision
from ahsp.pipeline.protocols import StructuredLLM
from ahsp.pipeline.state import ScanState
from ahsp.pipeline.structured import invoke_structured
from ahsp.store.repos import ProjectStore, ScanStore

MERGE_PROMPT = """A scanner found this Singapore government AI project:

{finding}

Existing tracked projects for the same agency:
{candidates}

Is the finding the SAME initiative as one of the existing projects (action \
"update" with its id), or a NEW one (action "create")? Different phases or \
announcements of one initiative are the same project.
"""


def merge_projects(state: ScanState, llm: StructuredLLM, projects: ProjectStore,
                   scans: ScanStore, agencies: list[dict] | None = None) -> dict:
    decider = llm.with_structured_output(MergeDecision)
    for item in state.get("findings", []):
        finding = item["finding"]
        try:
            finding.agency = canonicalize_agency(finding.agency, agencies or [])
            candidates = projects.candidates_for_agency(finding.agency)
            if candidates:
                prompt = MERGE_PROMPT.format(
                    finding=finding.model_dump_json(),
                    candidates=json.dumps(candidates))
                decision = invoke_structured(decider, prompt)
            else:
                decision = MergeDecision(action="create")

            candidate_ids = {c["id"] for c in candidates}
            existing_id = decision.existing_project_id
            if (decision.action == "update" and existing_id is not None
                    and existing_id in candidate_ids):
                project_id = existing_id
                projects.update(project_id, finding,
                                needs_enrichment=item["needs_enrichment"])
                scans.increment(state["scan_id"], "projects_updated")
            else:
                project_id = projects.create(
                    finding, needs_enrichment=item["needs_enrichment"])
                scans.increment(state["scan_id"], "projects_created")
            projects.link_source(project_id, item["document_id"])
        except Exception as exc:
            scans.add_error(state["scan_id"],
                            f"merge failed: {finding.project_name}: {exc}")
    return {}
