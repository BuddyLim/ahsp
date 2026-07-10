/**
 * The single primary action on the Explorer — kicks off a discovery run via the
 * shared start-scan flow (POST /scans, then route to the Monitor or a blocked
 * state). Wears the accent fill except while a scan is running or the budget
 * can't cover one, when it drops to the disabled treatment. Gating is decided by
 * the page (which knows the running scan and budget); this button only renders.
 */
type StartScanButtonProps = {
  scanning: boolean;
  disabled: boolean;
  onStart: () => void;
};

export function StartScanButton({ scanning, disabled, onStart }: StartScanButtonProps) {
  return (
    <button
      type="button"
      onClick={onStart}
      disabled={disabled}
      className={`inline-flex items-center gap-[7px] rounded-control border font-plex-sans text-[12.5px] font-medium text-white transition-opacity duration-[120ms] ${
        disabled
          ? "cursor-default border-text-muted bg-text-muted opacity-[.85]"
          : "border-accent bg-accent"
      }`}
      style={{ padding: "6px 13px" }}
    >
      {/* Custom radar/scan glyph: concentric ring, centre dot, sweep line. */}
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
        <path d="M12 12 L18.5 7.5" />
      </svg>
      <span>{scanning ? "Scanning…" : "Start scan"}</span>
    </button>
  );
}
