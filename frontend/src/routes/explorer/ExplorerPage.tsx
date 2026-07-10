import { useMemo, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { BudgetMeter } from "../../components/layout/BudgetMeter";
import { useProjects } from "../../api/hooks/useProjects";
import { useRunningScan } from "../../api/hooks/useRunningScan";
import { useUsage } from "../../api/hooks/useUsage";
import { useStartScanFlow } from "../scan/useStartScanFlow";
import { ExplorerToolbar } from "./ExplorerToolbar";
import { ProjectTable } from "./ProjectTable";
import { StartScanButton } from "./StartScanButton";
import { ExplorerStatusBar } from "./ExplorerStatusBar";
import { EmptyState } from "./EmptyState";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { ZeroResults } from "./ZeroResults";
import { filterAndSortProjects, type ExplorerFilters } from "./explorerFilters";

const INITIAL_FILTERS: ExplorerFilters = {
  agency: "All",
  status: "All",
  query: "",
  sort: "recency",
};

/**
 * The home screen: the tracked-project table with client-side filter, sort and
 * search over the fetched list, wrapped in the shared app chrome. Owns the
 * filter UI state and the branch between the loaded table and its edge states
 * (loading skeleton, first-run empty, zero-results). Server state and the
 * start-scan flow come from hooks; filtering/sort is pure (see explorerFilters).
 */
export function ExplorerPage() {
  const { data: projects, isLoading, isError } = useProjects();
  const { data: runningScan } = useRunningScan();
  const { data: usage } = useUsage();
  const { start, isPending: isStarting } = useStartScanFlow();
  const [filters, setFilters] = useState<ExplorerFilters>(INITIAL_FILTERS);

  const allProjects = useMemo(() => projects ?? [], [projects]);
  const visibleProjects = useMemo(
    () => filterAndSortProjects(allProjects, filters),
    [allProjects, filters],
  );
  const enrichmentCount = useMemo(
    () => allProjects.filter((project) => project.needsEnrichment).length,
    [allProjects],
  );

  // A run is "in flight" when the server reports one running or our own start is
  // mid-request; a scan can only start when neither holds and the budget covers
  // one more run (the same gate the backend enforces with its 409s).
  const isScanning = runningScan != null || isStarting;
  const budgetCoversScan = usage ? usage.remaining >= usage.budgetPerScan : true;
  const startDisabled = isScanning || !budgetCoversScan;

  function patchFilters(patch: Partial<ExplorerFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  const isEmpty = !isLoading && !isError && allProjects.length === 0;
  const toolbarDimmed = isLoading || isEmpty;

  return (
    <AppShell
      scanning={isScanning}
      topBarActions={
        <div className="flex items-center gap-[22px]">
          <BudgetMeter />
          <StartScanButton scanning={isScanning} disabled={startDisabled} onStart={start} />
        </div>
      }
      statusBar={
        isEmpty ? (
          <ExplorerStatusBar variant="empty" />
        ) : isLoading ? (
          <ExplorerStatusBar variant="loading" />
        ) : (
          <ExplorerStatusBar
            variant="list"
            shownCount={visibleProjects.length}
            totalCount={allProjects.length}
            enrichmentCount={enrichmentCount}
          />
        )
      }
    >
      <ExplorerToolbar filters={filters} onChange={patchFilters} dimmed={toolbarDimmed} />

      {isError ? (
        <div className="px-[22px] py-[56px] text-center text-[13px] text-negative-fail">
          Couldn't load projects. Try again shortly.
        </div>
      ) : isLoading ? (
        <LoadingSkeleton />
      ) : isEmpty ? (
        <EmptyState onStart={start} isStarting={isStarting} />
      ) : visibleProjects.length === 0 ? (
        <ZeroResults
          filters={filters}
          totalCount={allProjects.length}
          onChange={patchFilters}
          onClearAll={() => setFilters(INITIAL_FILTERS)}
        />
      ) : (
        <ProjectTable projects={visibleProjects} />
      )}
    </AppShell>
  );
}
