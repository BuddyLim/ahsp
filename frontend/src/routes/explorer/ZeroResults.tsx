import { EXPLORER_GRID_STYLE } from "./ProjectTableRow";
import type { ExplorerFilters } from "./explorerFilters";

/**
 * Shown when projects exist but the active filters hide them all — distinct from
 * the fresh-install empty state. The table header stays for continuity, then a
 * centered message lists the active filters as individually removable chips so
 * the analyst can widen one at a time rather than only clearing everything.
 */
const HEADERS = ["AGENCY", "PROJECT", "STATUS", "CONFIDENCE", "SUMMARY", "UPDATED"];

type ActiveChip = { key: keyof ExplorerFilters; label: string; value: string; reset: Partial<ExplorerFilters> };

function activeChips(filters: ExplorerFilters): ActiveChip[] {
  const chips: ActiveChip[] = [];
  if (filters.agency !== "All") {
    chips.push({ key: "agency", label: "AGENCY", value: filters.agency, reset: { agency: "All" } });
  }
  if (filters.status !== "All") {
    const value = filters.status.charAt(0).toUpperCase() + filters.status.slice(1);
    chips.push({ key: "status", label: "STATUS", value, reset: { status: "All" } });
  }
  const query = filters.query.trim();
  if (query) {
    chips.push({ key: "query", label: "SEARCH", value: `“${query}”`, reset: { query: "" } });
  }
  return chips;
}

export function ZeroResults({
  filters,
  totalCount,
  onChange,
  onClearAll,
}: {
  filters: ExplorerFilters;
  totalCount: number;
  onChange: (patch: Partial<ExplorerFilters>) => void;
  onClearAll: () => void;
}) {
  const chips = activeChips(filters);

  return (
    <div className="px-[22px]">
      <div className="border-b border-border-subtle px-[12px] py-[10px]" style={EXPLORER_GRID_STYLE}>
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

      <div className="flex flex-col items-center justify-center px-[24px] pb-[60px] pt-[66px] text-center">
        <div className="mb-[18px] flex h-[46px] w-[46px] items-center justify-center rounded-tile border border-border-divider bg-surface-raised">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A29D93" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.5" y2="16.5" />
          </svg>
        </div>
        <h2 className="m-0 mb-[9px] font-plex-sans text-[17px] font-bold tracking-[-.01em] text-text-heading">
          No projects match these filters
        </h2>
        <p
          className="m-0 mb-[20px] max-w-[428px] text-[13px] leading-[1.6] text-text-muted"
          style={{ textWrap: "pretty" }}
        >
          All <span className="font-plex-mono text-text-secondary">{totalCount}</span> tracked
          projects are hidden by the current combination. Try widening one of them — or clear all to
          start fresh.
        </p>

        {chips.length > 0 && (
          <div className="mb-[24px] flex flex-wrap items-center justify-center gap-2">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-[7px] rounded-control border border-border-control bg-surface-input py-[4px] pl-[10px] pr-[5px]"
              >
                <span className="text-[9.5px] font-medium tracking-[.08em] text-text-label">
                  {chip.label}
                </span>
                <span className="text-[12px] font-medium text-[#34322C]">{chip.value}</span>
                <button
                  type="button"
                  aria-label={`Clear ${chip.label.toLowerCase()} filter`}
                  onClick={() => onChange(chip.reset)}
                  className="inline-flex h-[16px] w-[16px] items-center justify-center rounded-chip bg-[#F1EFEA] hover:bg-[#E7E4DD]"
                >
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#8A857C" strokeWidth="2.6" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-[7px] rounded-control border border-accent bg-accent px-[14px] py-[7px] font-plex-sans text-[12.5px] font-medium text-white hover:brightness-[1.08]"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18" />
            <path d="M7 12h10" />
            <path d="M11 18h2" />
          </svg>
          <span>Clear all filters</span>
        </button>
      </div>
    </div>
  );
}
