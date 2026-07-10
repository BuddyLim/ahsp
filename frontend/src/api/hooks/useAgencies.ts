import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { apiClient } from "../client";
import { SEED_AGENCIES, type AgencyRecord } from "../../lib/agencies";

// Query hooks live under `src/api/hooks/` so every server-state entry point sits
// beside the typed client it wraps. Components consume the resolver built from
// this via `AgencyProvider`, never the client directly.

/**
 * The canonical agency list from `GET /agencies` (API_GAPS #1). Only `name` and
 * `aliases` are needed to resolve agency strings; `homepage` is carried by the
 * wire but not used by the UI, so it's dropped at this typed edge.
 *
 * `initialData` is the embedded `SEED_AGENCIES`, so the list is available
 * synchronously on first render (nothing renders blank before the fetch) and is
 * simply refreshed from the server once it resolves.
 */
export function useAgencies(): UseQueryResult<AgencyRecord[]> {
  return useQuery({
    queryKey: ["agencies"],
    initialData: SEED_AGENCIES as AgencyRecord[],
    queryFn: async () => {
      const { data, error } = await apiClient.GET("/agencies");
      if (error) throw new Error("Failed to load agencies");
      return data.map((agency) => ({ name: agency.name, aliases: agency.aliases }));
    },
  });
}
