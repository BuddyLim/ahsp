import type { components } from "../../api/schema";
import type { Project } from "../../api/hooks/useProjects";

type ProjectStatus = components["schemas"]["ProjectStatus"];

/** "All" plus the three real statuses — the Explorer's status segmented control. */
export type StatusFilter = "All" | ProjectStatus;
export type SortMode = "recency" | "confidence" | "status";

export type ExplorerFilters = {
  /** Exact agency name, or "All". */
  agency: string;
  status: StatusFilter;
  query: string;
  sort: SortMode;
};

// Certainty weighting for the "status" sort: confirmed projects float up.
const STATUS_WEIGHT: Record<ProjectStatus, number> = {
  announced: 3,
  planned: 2,
  speculative: 1,
};

function matches(project: Project, filters: ExplorerFilters): boolean {
  if (filters.agency !== "All" && project.agency !== filters.agency) return false;
  if (filters.status !== "All" && project.status !== filters.status) return false;

  const query = filters.query.trim().toLowerCase();
  if (!query) return true;

  // Search spans name + summary + agency, case-insensitive (the design's
  // "projects, agencies, keywords" placeholder).
  const haystack = `${project.name} ${project.summary} ${project.agency}`.toLowerCase();
  return haystack.includes(query);
}

/**
 * Narrow, then order the project list entirely client-side (the API returns the
 * full set unsorted). recency = newest first; confidence = highest first;
 * status = by certainty weight, ties broken by recency. Pure and total — a new
 * array is returned, the input is never mutated.
 */
export function filterAndSortProjects(
  projects: readonly Project[],
  filters: ExplorerFilters,
): Project[] {
  const filtered = projects.filter((project) => matches(project, filters));

  return filtered.sort((a, b) => {
    if (filters.sort === "confidence") return b.confidence - a.confidence;
    if (filters.sort === "status") {
      const byWeight = STATUS_WEIGHT[b.status] - STATUS_WEIGHT[a.status];
      if (byWeight !== 0) return byWeight;
    }
    // recency (and the status tie-break): most recently updated first.
    return b.lastUpdated.getTime() - a.lastUpdated.getTime();
  });
}
