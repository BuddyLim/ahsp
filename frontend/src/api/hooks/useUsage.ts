import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { apiClient } from "../client";
import type { components } from "../schema";

type UsageDto = components["schemas"]["Usage"];

/**
 * The monthly search-budget snapshot. `remaining` is derived here (not in
 * components) so the budget meter and the "can I scan?" gate read the same
 * number. Budget is server-owned; the client only reads it.
 */
export type Usage = {
  monthToDate: number;
  monthlyLimit: number;
  budgetPerScan: number;
  remaining: number;
};

function toUsage(dto: UsageDto): Usage {
  return {
    monthToDate: dto.month_to_date,
    monthlyLimit: dto.monthly_limit,
    budgetPerScan: dto.budget_per_scan,
    remaining: dto.monthly_limit - dto.month_to_date,
  };
}

export function useUsage(): UseQueryResult<Usage> {
  return useQuery({
    queryKey: ["usage"],
    queryFn: async () => {
      const { data, error } = await apiClient.GET("/usage");
      if (error) throw new Error("Failed to load usage");
      return toUsage(data);
    },
  });
}
