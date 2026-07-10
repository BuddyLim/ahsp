import { AgencyBadge } from "../../components/ui/AgencyBadge";
import { StatusChip } from "../../components/ui/StatusChip";
import { useAgencyResolver } from "../../lib/AgencyContext";
import { formatDay, relativeTime } from "../../lib/time";
import type { ProjectDetail } from "../../api/hooks/useProject";

/**
 * The record's identity block: provenance line (badge · code · full agency),
 * the project name with an inline "Needs enrichment" pill when incomplete, and a
 * status + first-seen/last-updated strip. Everything above the two-column body.
 */
export function RecordHeader({ project }: { project: ProjectDetail }) {
  const { codeForAgency, aliasForAgency, fullNameForAgency } = useAgencyResolver();
  return (
    <header>
      {/* Provenance line */}
      <div className="mb-[14px] flex items-center gap-[9px]">
        <AgencyBadge code={codeForAgency(project.agency)} />
        <span className="font-plex-mono text-[11.5px] font-medium text-text-secondary">
          {aliasForAgency(project.agency)}
        </span>
        <span className="text-[#D3CEC5]">·</span>
        <span className="text-[11.5px] text-[#9A958B]">{fullNameForAgency(project.agency)}</span>
      </div>

      {/* Name + enrichment pill */}
      <div className="mb-[16px] flex flex-wrap items-start gap-4">
        <h1
          className="m-0 font-plex-sans text-[27px] font-bold leading-[1.2] tracking-[-.015em] text-text-heading"
          style={{ maxWidth: 760, textWrap: "balance" }}
        >
          {project.name}
        </h1>
        {project.needsEnrichment && (
          <span
            className="mt-[6px] inline-flex flex-none items-center gap-1 rounded-seg border border-[#E8D8B4] bg-[#F7EFDE] px-2 py-[3px] text-[11px] font-medium text-caveat-enrich"
          >
            <svg
              width="12"
              height="12"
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
            <span>Needs enrichment</span>
          </span>
        )}
      </div>

      {/* Status + provenance strip */}
      <div className="flex flex-wrap items-center gap-5 border-b border-border-divider pb-[22px]">
        <StatusChip status={project.status} />
        <ProvenanceStat label="FIRST SEEN">
          <span className="font-plex-mono text-[11.5px] text-text-secondary">
            {formatDay(project.firstSeen)}
          </span>
        </ProvenanceStat>
        <ProvenanceStat label="LAST UPDATED">
          <span className="font-plex-mono text-[11.5px] text-text-secondary">
            {formatDay(project.lastUpdated)}
          </span>
          <span className="inline-flex items-center gap-[5px] text-[11px] text-[#7C9E84]">
            <span className="h-[5px] w-[5px] rounded-full bg-positive-live" />
            updated {relativeTime(project.lastUpdated)} ago
          </span>
        </ProvenanceStat>
      </div>
    </header>
  );
}

function ProvenanceStat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-medium tracking-[.09em] text-text-label">{label}</span>
      {children}
    </div>
  );
}
