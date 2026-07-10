import type { components } from "../../api/schema";

type ProjectStatus = components["schemas"]["ProjectStatus"];

/**
 * Status chip whose visual weight encodes certainty: the more confirmed a
 * project, the heavier the treatment. `announced` is a solid dark fill,
 * `planned` an outlined medium, `speculative` a dashed ghost with a hollow
 * dot. This weight-encodes-certainty rule is the whole point of the component —
 * do not flatten the three into one style.
 */
type ChipStyle = {
  container: React.CSSProperties;
  dot: React.CSSProperties;
};

const CHIP_STYLES: Record<ProjectStatus, ChipStyle> = {
  announced: {
    container: {
      background: "#2A2723",
      border: "1px solid #2A2723",
      color: "#F6F5F2",
      fontWeight: 500,
    },
    dot: { background: "#7FB98A" },
  },
  planned: {
    container: {
      background: "transparent",
      border: "1px solid #C6C1B8",
      color: "#4C4840",
      fontWeight: 500,
    },
    dot: { background: "#B99A4F" },
  },
  speculative: {
    container: {
      background: "transparent",
      border: "1px dashed #D3CEC5",
      color: "#A29D93",
      fontWeight: 400,
    },
    // Hollow ring rather than a filled dot — the lightest possible signal.
    dot: { background: "transparent", border: "1px solid #C2BCB1" },
  },
};

export function StatusChip({ status }: { status: ProjectStatus }) {
  const style = CHIP_STYLES[status];
  return (
    <span
      className="inline-flex items-center rounded-chip font-plex-sans text-[11px]"
      style={{ gap: 5, padding: "2.5px 8px", ...style.container }}
    >
      <span
        className="inline-block rounded-full"
        style={{ width: 5, height: 5, ...style.dot }}
      />
      {status}
    </span>
  );
}
