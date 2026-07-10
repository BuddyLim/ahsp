/**
 * The Explorer's footer readout. Its content depends on the screen's state: the
 * normal list shows counts + enrichment + a live pipeline dot; the first-run
 * empty state reads idle; the loading state reads "loading". Modelled as a
 * discriminated `variant` so each state supplies exactly the fields it has.
 */
type ExplorerStatusBarProps =
  | { variant: "empty" }
  | { variant: "loading" }
  | { variant: "list"; shownCount: number; totalCount: number; enrichmentCount: number };

const barClasses =
  "flex flex-none items-center gap-[16px] border-t border-border-divider bg-surface-sunken px-[22px] py-[9px] font-plex-mono text-[11px] text-[#9A958B]";

function PipelineDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-[6px]">
      <span className="rounded-full" style={{ width: 6, height: 6, background: color }} />
      {label}
    </span>
  );
}

export function ExplorerStatusBar(props: ExplorerStatusBarProps) {
  if (props.variant === "empty") {
    return (
      <div className={barClasses}>
        <span>No projects tracked</span>
        <span className="text-[#D3CEC5]">|</span>
        <span>No scans run yet</span>
        <div className="flex-1" />
        <PipelineDot color="#C2BCB1" label="discovery pipeline idle" />
      </div>
    );
  }

  if (props.variant === "loading") {
    return (
      <div className={barClasses}>
        <span>Loading projects…</span>
        <span className="text-[#D3CEC5]">|</span>
        <span>Fetching latest records</span>
        <div className="flex-1" />
        <PipelineDot color="#7FB98A" label="discovery pipeline active" />
      </div>
    );
  }

  return (
    <div className={barClasses}>
      <span>
        Showing <span className="text-text-secondary">{props.shownCount}</span> / {props.totalCount}{" "}
        tracked
      </span>
      <span className="text-[#D3CEC5]">|</span>
      <span className="text-caveat-enrich">{props.enrichmentCount} need enrichment</span>
      <div className="flex-1" />
      <PipelineDot color="#7FB98A" label="discovery pipeline active" />
    </div>
  );
}
