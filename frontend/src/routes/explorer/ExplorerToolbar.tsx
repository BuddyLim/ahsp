import { AgencyFilterDropdown } from "./AgencyFilterDropdown";
import { SegmentedControl } from "./SegmentedControl";
import type { ExplorerFilters, SortMode, StatusFilter } from "./explorerFilters";

const STATUS_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: "All", label: "All" },
  { value: "announced", label: "announced" },
  { value: "planned", label: "planned" },
  { value: "speculative", label: "speculative" },
];

const SORT_OPTIONS: readonly { value: SortMode; label: string }[] = [
  { value: "recency", label: "recency" },
  { value: "confidence", label: "confidence" },
  { value: "status", label: "status" },
];

type ExplorerToolbarProps = {
  filters: ExplorerFilters;
  onChange: (patch: Partial<ExplorerFilters>) => void;
  /** When true (empty / loading), the toolbar dims and stops taking input —
   *  there's nothing to filter yet. */
  dimmed?: boolean;
};

/**
 * The filter row: agency select, status segmented, free-text search, sort
 * segmented. Owns no state of its own — it reads the current filters and emits
 * partial patches, so the page stays the single source of filter truth.
 */
export function ExplorerToolbar({ filters, onChange, dimmed = false }: ExplorerToolbarProps) {
  return (
    <div
      className="flex items-center gap-[14px] border-b border-border-divider bg-surface-sunken px-[22px] py-[11px]"
      style={dimmed ? { opacity: 0.55, pointerEvents: "none" } : undefined}
    >
      <AgencyFilterDropdown value={filters.agency} onChange={(agency) => onChange({ agency })} />

      <SegmentedControl
        label="STATUS"
        boxed
        options={STATUS_OPTIONS}
        value={filters.status}
        onChange={(status) => onChange({ status })}
      />

      <div className="relative flex flex-1 items-center">
        <svg
          className="pointer-events-none absolute left-[11px]"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#A29D93"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.5" y2="16.5" />
        </svg>
        <input
          value={filters.query}
          onChange={(event) => onChange({ query: event.target.value })}
          placeholder="Search projects, agencies, keywords…"
          className="w-full rounded-control border border-border-control bg-surface-input font-plex-sans text-[12.5px] text-text-primary"
          style={{ padding: "6px 12px 6px 34px" }}
        />
      </div>

      <SegmentedControl
        label="SORT"
        options={SORT_OPTIONS}
        value={filters.sort}
        onChange={(sort) => onChange({ sort })}
      />
    </div>
  );
}
