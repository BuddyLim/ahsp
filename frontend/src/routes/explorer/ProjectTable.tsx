import { EXPLORER_GRID_STYLE, ProjectTableRow } from "./ProjectTableRow";
import type { Project } from "../../api/hooks/useProjects";

const HEADERS = ["AGENCY", "PROJECT", "STATUS", "CONFIDENCE", "SUMMARY", "UPDATED"];

/**
 * The project table: a sticky-styled header row over the (already filtered and
 * sorted) rows. When the filtered set is empty it renders the inline
 * empty-filter state in place of rows.
 */
export function ProjectTable({ projects }: { projects: readonly Project[] }) {
  return (
    <div className="px-[22px]">
      <div
        className="border-b border-border-subtle px-[12px] py-[10px]"
        style={EXPLORER_GRID_STYLE}
      >
        {HEADERS.map((header, index) => (
          <div
            key={header}
            className={`text-[10px] font-medium tracking-[.09em] text-text-label ${
              index === HEADERS.length - 1 ? "text-right" : ""
            }`}
          >
            {header}
          </div>
        ))}
      </div>

      {projects.length === 0 ? (
        <div className="px-[12px] py-[56px] text-center text-[13px] text-text-label">
          No projects match the current filters.
        </div>
      ) : (
        projects.map((project) => <ProjectTableRow key={project.id} project={project} />)
      )}
    </div>
  );
}
