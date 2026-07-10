import { useUsage } from "../../api/hooks/useUsage";
import { currentMonthAbbrev } from "../../lib/time";

/**
 * The monthly search-budget readout for the top bar: a fixed 132px track filled
 * by month-to-date spend, plus a "used / limit" numeral. Self-fetching (data
 * lives next to where it renders) so any screen can drop it into the chrome.
 * Renders nothing until usage is known — the meter would be meaningless empty.
 */
export function BudgetMeter() {
  const { data: usage } = useUsage();
  if (!usage) return null;

  const fillPct = usage.monthlyLimit === 0 ? 0 : (usage.monthToDate / usage.monthlyLimit) * 100;

  return (
    <div
      className="flex items-center gap-[11px] border-r border-border-divider pr-[20px]"
      style={{ height: 26 }}
    >
      <span className="text-[9.5px] font-medium tracking-[.11em] text-[#9A958B]">
        SEARCH BUDGET
      </span>
      <span
        className="overflow-hidden rounded-[3px] bg-confidence-track"
        style={{ width: 132, height: 5 }}
      >
        <span
          className="block h-full rounded-[3px] bg-text-secondary"
          style={{ width: `${fillPct.toFixed(1)}%` }}
        />
      </span>
      <span className="font-plex-mono text-[12px] text-text-secondary">
        <span className="font-medium text-text-primary">{usage.monthToDate}</span> /{" "}
        {usage.monthlyLimit}
      </span>
      <span className="text-[10.5px] text-text-faint">credits · {currentMonthAbbrev()}</span>
    </div>
  );
}
