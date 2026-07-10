import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { apiClient } from "../client";
import type { components } from "../schema";
import { parseBackendDate } from "../../lib/time";
import type { Project } from "./useProjects";

// Query hook for a single record. Mirrors useProjects' DTO→domain mapping
// (enrichment flag → boolean, datetimes → Date) at this typed edge, and adds the
// record's sources plus a distinct not-found signal the page can branch on.

type ProjectDetailDto = components["schemas"]["ProjectDetail"];

/** A captured source document. The wire shape is only `{ id, url, title }` — the
 *  hostname-derived kind and host/path are computed at render, not stored. */
export type Source = components["schemas"]["Source"];

/** The full domain record consumed by the Detail view: a `Project` plus its
 *  sources. Shares `Project`'s coercions (boolean enrichment flag, `Date`s). */
export type ProjectDetail = Project & { sources: Source[] };

/**
 * Raised when `GET /projects/{id}` returns 404, so the page can render the
 * "record isn't here" state instead of a generic error. A dedicated error type
 * (not a magic string) lets the component branch on `error instanceof
 * ProjectNotFoundError` without inspecting messages.
 */
export class ProjectNotFoundError extends Error {
  constructor(public readonly projectId: number) {
    super(`Project ${projectId} not found`);
    this.name = "ProjectNotFoundError";
  }
}

function toProjectDetail(dto: ProjectDetailDto): ProjectDetail {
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
    sources: dto.sources,
  };
}

/**
 * One tracked project and its sources, keyed by id. A 404 surfaces as a
 * `ProjectNotFoundError` in the query's `error` (distinct from transport/other
 * failures); retrying a genuine 404 is pointless, so it's excluded from retries.
 */
export function useProject(id: number): UseQueryResult<ProjectDetail> {
  return useQuery({
    queryKey: ["project", id],
    queryFn: async () => {
      const { data, error, response } = await apiClient.GET("/projects/{id}", {
        params: { path: { id } },
      });
      if (response.status === 404) throw new ProjectNotFoundError(id);
      if (error || !data) throw new Error("Failed to load project");
      return toProjectDetail(data);
    },
    retry: (failureCount, error) =>
      !(error instanceof ProjectNotFoundError) && failureCount < 3,
  });
}
