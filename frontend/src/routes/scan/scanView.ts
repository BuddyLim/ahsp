import type { Scan } from "../../api/hooks/useScan";

/**
 * The Scan Monitor's card renders exactly one of these mutually-exclusive views.
 * The three backend statuses (`running` / `completed` / `failed`) fan out to
 * four views because a `completed` run splits on whether it hit per-agency
 * errors — a distinction the status field alone doesn't carry. Modelling it as a
 * discriminated union makes the invalid states ("failed but clean results",
 * "running with a finished time") unrepresentable at the type level; each view
 * component receives only the shape it needs.
 */
export type ScanView =
  | { kind: "running"; scan: Scan }
  | { kind: "completedWithErrors"; scan: Scan }
  | { kind: "completedClean"; scan: Scan }
  | { kind: "failed"; scan: Scan };

export function toScanView(scan: Scan): ScanView {
  switch (scan.status) {
    case "running":
      return { kind: "running", scan };
    case "failed":
      return { kind: "failed", scan };
    case "completed":
      return scan.errors.length > 0
        ? { kind: "completedWithErrors", scan }
        : { kind: "completedClean", scan };
  }
}
