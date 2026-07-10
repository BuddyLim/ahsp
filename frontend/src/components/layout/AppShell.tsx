import { Link } from "react-router-dom";

/**
 * The app chrome shared by the main screens (Explorer now; Detail and Scan
 * Monitor in later slices). It owns the top bar, the scan-progress strip and
 * the status-bar frame, and exposes slots so each screen supplies its own
 * top-bar actions and status-bar content while the wordmark, spacing and
 * dividers stay identical everywhere.
 */
type AppShellProps = {
  /** When true, the 2px progress strip under the top bar animates. */
  scanning?: boolean;
  /** Content directly after the wordmark, before the spacer (e.g. Detail's
   *  "‹ All projects" back link). Left-aligned. */
  topBarLeading?: React.ReactNode;
  /** Right-aligned top-bar content (e.g. budget meter + Start scan). */
  topBarActions?: React.ReactNode;
  /** Full-width status bar content pinned to the bottom. */
  statusBar?: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({
  scanning = false,
  topBarLeading,
  topBarActions,
  statusBar,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-app">
      <header
        className="flex flex-none items-center gap-[22px] border-b border-border-divider bg-surface-raised px-[22px]"
        style={{ height: 52 }}
      >
        <Link to="/" className="flex items-baseline gap-[10px] no-underline">
          <span className="flex items-center gap-2">
            <span className="rounded-[1px] bg-accent" style={{ width: 9, height: 9 }} />
            <span className="font-plex-sans text-[15px] font-bold tracking-[-.01em] text-text-primary">
              ahsp
            </span>
          </span>
          <span className="text-[11px] tracking-[.02em] text-[#9A958B]">
            AI Horizon Sensing · SG Public Sector
          </span>
        </Link>

        {topBarLeading}

        <div className="flex-1" />

        {topBarActions}
      </header>

      {/* Scan-progress strip. The sweeping bar animates only while a run is in
          flight; the 2px lane is always present so nothing below shifts. */}
      <div className="relative flex-none overflow-hidden" style={{ height: 2 }}>
        {scanning && (
          <div
            className="absolute left-0 top-0 rounded-[2px] bg-accent animate-ahsp-scan"
            style={{ height: 2, width: "18%" }}
          />
        )}
      </div>

      <main className="flex-1">{children}</main>

      {statusBar}
    </div>
  );
}
