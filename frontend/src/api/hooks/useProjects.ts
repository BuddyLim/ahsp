import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { apiClient } from "../client";
import type { components } from "../schema";
import { parseBackendDate } from "../../lib/time";

// Query hooks live under `src/api/hooks/` so every server-state entry point sits
// beside the typed client it wraps. Components import from here, never the
// client directly (DESIGN.md / CLAUDE.md rule 3).

type ProjectDto = components["schemas"]["Project"];
type ProjectStatus = components["schemas"]["ProjectStatus"];

/**
 * The domain shape components consume. Distinct from the wire DTO: the `0|1`
 * enrichment flag is a real boolean and the UTC datetime strings are `Date`s,
 * so no component ever re-does these coercions (they happen once, here, at the
 * typed edge).
 */
export type Project = {
  id: number;
  agency: string;
  name: string;
  status: ProjectStatus;
  summary: string;
  timeline: string | null;
  budgetMentioned: string | null;
  needsEnrichment: boolean;
  confidence: number;
  firstSeen: Date;
  lastUpdated: Date;
};

function toProject(dto: ProjectDto): Project {
  return {
    id: dto.id,
    agency: dto.agency,
    name: dto.name,
    status: dto.status,
    summary: dto.summary,
    timeline: dto.timeline,
    budgetMentioned: dto.budget_mentioned,
    needsEnrichment: dto.needs_enrichment === 1,
    confidence: dto.confidence,
    firstSeen: parseBackendDate(dto.first_seen),
    lastUpdated: parseBackendDate(dto.last_updated),
  };
}

/**
 * The full tracked-project list. Fetched unfiltered — the Explorer filters,
 * sorts and searches client-side (the API offers no server sort/pagination, so
 * doing it in the browser is both correct and cheaper than round-trips).
 */
export function useProjects(): UseQueryResult<Project[]> {
  return useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await apiClient.GET("/projects");
      if (error) throw new Error("Failed to load projects");
      return data.map(toProject);
    },
  });
}
