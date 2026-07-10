import { Link } from "react-router-dom";
import type { CSSProperties } from "react";
import { AgencyBadge } from "../../components/ui/AgencyBadge";
import { StatusChip } from "../../components/ui/StatusChip";
import { ConfidenceMeter } from "../../components/ui/ConfidenceMeter";
import { useAgencyResolver } from "../../lib/AgencyContext";
import { relativeTime } from "../../lib/time";
import type { Project } from "../../api/hooks/useProjects";

/**
 * The one grid definition shared by the header and every data row, so their
 * columns line up by construction. Transcribed verbatim from the handoff's row
 * anatomy — do not fork it per-cell.
 */
export const EXPLORER_GRID_STYLE: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "114px minmax(150px,1.3fr) 122px 108px minmax(190px,1.85fr) 58px",
  columnGap: 18,
  alignItems: "center",
};

const truncate = "overflow-hidden text-ellipsis whitespace-nowrap";

/**
 * A single project row. The whole row is a link into the detail view. Renders
 * absence explicitly: when neither timeline nor budget is disclosed, the
 * summary gains a faint italic caveat rather than hiding the gap.
 */
export function ProjectTableRow({ project }: { project: Project }) {
  const { codeForAgency, aliasForAgency } = useAgencyResolver();
  const hasNoTimelineOrBudget = project.timeline === null && project.budgetMentioned === null;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="border-b border-border-row px-[12px] py-[9px] no-underline transition-colors duration-[120ms] hover:bg-surface-raised"
      style={EXPLORER_GRID_STYLE}
    >
      {/* AGENCY */}
      <div className="flex min-w-0 items-center gap-2">
        <AgencyBadge code={codeForAgency(project.agency)} />
        <span
          className={`font-plex-mono text-[11.5px] font-medium text-text-secondary ${truncate}`}
          title={project.agency}
        >
          {aliasForAgency(project.agency)}
        </span>
      </div>

      {/* PROJECT + enrich caveat */}
      <div className="flex min-w-0 items-center gap-2">
        <span className={`font-plex-sans text-[13px] font-bold text-text-heading ${truncate}`}>
          {project.name}
        </span>
        {project.needsEnrichment && (
          <span
            title="Needs enrichment — key fields incomplete"
            className="inline-flex flex-none items-center gap-[3px] text-caveat-enrich"
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3 L22 20 H2 Z" />
              <line x1="12" y1="10" x2="12" y2="14" />
              <circle cx="12" cy="17.4" r="0.7" fill="currentColor" stroke="none" />
            </svg>
            <span className="text-[9.5px] tracking-[.02em]">enrich</span>
          </span>
        )}
      </div>

      {/* STATUS */}
      <div>
        <StatusChip status={project.status} />
      </div>

      {/* CONFIDENCE */}
      <div>
        <ConfidenceMeter value={project.confidence} />
      </div>

      {/* SUMMARY */}
      <div className={`min-w-0 text-[12.5px] text-text-muted ${truncate}`}>
        {project.summary}
        {hasNoTimelineOrBudget && (
          <span className="italic text-text-label"> · no timeline / budget</span>
        )}
      </div>

      {/* UPDATED */}
      <div className="text-right font-plex-mono text-[11.5px] text-text-subtle">
        {relativeTime(project.lastUpdated)}
      </div>
    </Link>
  );
}
