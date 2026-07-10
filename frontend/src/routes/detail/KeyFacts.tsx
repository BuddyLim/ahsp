import { useAgencyResolver } from "../../lib/AgencyContext";
import type { AgencyResolver } from "../../lib/agencies";
import { formatDay, relativeTime } from "../../lib/time";
import type { ProjectDetail } from "../../api/hooks/useProject";

/**
 * The KEY FACTS definition list. Rows are limited to what the slim spec actually
 * carries — agency, status, timeline, budget, first-seen, last-updated. Timeline
 * and budget are nullable; when absent they render as an explicit italic
 * "not disclosed" row with a dash rule rather than being hidden. Rendering
 * absence is a core product stance (DESIGN.md) — never drop the row.
 */

type Fact =
  | { label: string; value: string; note?: string }
  | { label: string; absentLabel: string };

function isAbsent(fact: Fact): fact is { label: string; absentLabel: string } {
  return "absentLabel" in fact;
}

function factsFor(project: ProjectDetail, resolver: AgencyResolver): Fact[] {
  return [
    {
      label: "Agency",
      value: resolver.fullNameForAgency(project.agency),
      note: resolver.aliasForAgency(project.agency),
    },
    {
      label: "Status",
      value: project.status.charAt(0).toUpperCase() + project.status.slice(1),
    },
    project.timeline === null
      ? { label: "Timeline", absentLabel: "No timeline disclosed" }
      : { label: "Timeline", value: project.timeline },
    project.budgetMentioned === null
      ? { label: "Budget", absentLabel: "Budget not disclosed" }
      : { label: "Budget", value: project.budgetMentioned },
    { label: "First seen", value: formatDay(project.firstSeen) },
    {
      label: "Last updated",
      value: formatDay(project.lastUpdated),
      note: `updated ${relativeTime(project.lastUpdated)} ago`,
    },
  ];
}

export function KeyFacts({ project }: { project: ProjectDetail }) {
  const resolver = useAgencyResolver();
  return (
    <section>
      <div className="mb-[6px] text-[10px] font-medium uppercase tracking-[.11em] text-text-label">
        KEY FACTS
      </div>
      <div>
        {factsFor(project, resolver).map((fact) => (
          <div
            key={fact.label}
            className="grid grid-cols-[150px_1fr] items-baseline gap-[18px] border-b border-border-row py-3"
          >
            <div className="text-[11px] font-medium uppercase tracking-[.05em] text-text-subtle">
              {fact.label}
            </div>
            {isAbsent(fact) ? (
              <div className="inline-flex items-center gap-[7px] text-[12.5px] italic text-text-faint">
                <span className="h-px w-[14px] bg-[#CFCABF]" />
                {fact.absentLabel}
              </div>
            ) : (
              <div className="text-[13.5px] leading-[1.5] text-[#34322C]">
                {fact.value}
                {fact.note && (
                  <span className="mt-[3px] block text-[11.5px] text-[#9A958B]">{fact.note}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
