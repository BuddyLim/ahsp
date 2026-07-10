import type { CSSProperties } from "react";
import { EXPLORER_GRID_STYLE } from "./ProjectTableRow";

/**
 * The table's loading state: the real header over shimmer placeholders on the
 * same grid, so the layout doesn't jump when data arrives. The shimmer gradient
 * is the one sanctioned decorative gradient (DESIGN.md) — it's functional, and
 * `ahsp-shimmer` is a named keyframe.
 */
const HEADERS = ["AGENCY", "PROJECT", "STATUS", "CONFIDENCE", "SUMMARY", "UPDATED"];

// Varied widths per row so the skeleton reads as content, not a fill pattern.
const ROW_WIDTHS: readonly { name: string; summary: string }[] = [
  { name: "82%", summary: "94%" },
  { name: "64%", summary: "78%" },
  { name: "90%", summary: "88%" },
  { name: "56%", summary: "96%" },
  { name: "74%", summary: "70%" },
  { name: "88%", summary: "92%" },
  { name: "60%", summary: "82%" },
  { name: "80%", summary: "76%" },
  { name: "70%", summary: "90%" },
];

const shimmer: CSSProperties = {
  background: "linear-gradient(90deg,#ECE9E3 25%,#F5F3EF 50%,#ECE9E3 75%)",
  backgroundSize: "180% 100%",
};

function Bar({ width, height, radius }: { width: number | string; height: number; radius: number }) {
  return (
    <div className="animate-ahsp-shimmer" style={{ ...shimmer, width, height, borderRadius: radius }} />
  );
}

export function LoadingSkeleton() {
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

      {ROW_WIDTHS.map((row, index) => (
        <div
          key={index}
          className="border-b border-border-row px-[12px] py-[11px]"
          style={EXPLORER_GRID_STYLE}
        >
          <div className="flex items-center gap-2">
            <Bar width={24} height={18} radius={4} />
            <Bar width={46} height={10} radius={3} />
          </div>
          <Bar width={row.name} height={11} radius={3} />
          <Bar width={78} height={20} radius={5} />
          <div className="flex items-center gap-[9px]">
            <Bar width={46} height={5} radius={3} />
            <Bar width={26} height={10} radius={3} />
          </div>
          <Bar width={row.summary} height={10} radius={3} />
          <div className="ml-auto">
            <Bar width={26} height={10} radius={3} />
          </div>
        </div>
      ))}
    </div>
  );
}
