---
# Machine-parseable design tokens. The prose below explains how to use them.
# Source of truth: design_handoff_ahsp/README.md (the handoff GOVERNS on any
# conflict with INSTRUCTIONS.md or docs/ui-primer.md — design-handoff-wins).
color:
  surface:
    app: "#F6F5F2"      # page background
    raised: "#FCFBF9"   # header, cards, panels
    sunken: "#FAF9F6"   # toolbar, table header, status bar, footers
    input: "#FFFFFF"    # inputs, buttons, dropdowns
  border:
    divider: "#E6E3DD"  # section & chrome dividers
    row: "#EEEBE5"      # table row dividers
    control: "#DCD8D1"  # inputs, buttons
    subtle: "#E2DED7"   # segmented control, badges
  text:
    primary: "#26251F"
    heading: "#221F1B"  # project names, h1s
    secondary: "#57534B"
    muted: "#6B6862"
    subtle: "#8A857C"   # timestamps, secondary mono
    label: "#A29D93"    # uppercase section labels
    faint: "#B0ABA1"    # de-emphasized / disabled / absent values
  accent:               # THE one themeable colour — a single CSS var
    default: "#2B4ED0"
    hover: "#1D3AA6"
    options: ["#2B4ED0", "#1F6F5C", "#9A3B2E"]  # blue / green / red
  semantic:
    caveat_enrich: "#9A6B1E"   # amber — needs enrichment / warnings
    positive_live: "#7FB98A"   # green dot — pipeline active
    negative_fail: "#9A3B2E"   # red — failed scan / budget exhausted
    selection: "#DDE3F7"
  confidence_ladder:    # bar darkens as confidence rises
    ge_0_80: "#2A2723"  # high (near-black)
    ge_0_60: "#57534B"  # medium
    ge_0_45: "#8A857C"  # low
    lt_0_45: "#B4AFA6"  # faint
    track: "#E9E6E0"    # empty track
    numeral_ge_0_5: "#34322C"
    numeral_lt_0_5: "#8A857C"
font:
  sans: "IBM Plex Sans"   # 400/500/700 — all UI text
  mono: "IBM Plex Mono"   # 400/500 — data, numerals, codes, timestamps, IDs, hosts
  body_px: 13
  body_line_height: 1.45
spacing_px: [2, 4, 6, 8, 12, 16, 18, 22]
radius_px:
  chip: 4
  seg: 5
  control: 6
  notice: 7
  card: 8
  card_lg: 10
  tile: 11
  tile_lg: 14
shadow:
  card: "0 1px 2px rgba(38,37,31,.04)"
  dropdown: "0 10px 28px rgba(38,37,31,.12)"
motion:
  ceiling_ms: 200
  keyframes: [ahsp-scan, ahsp-shimmer, ahsp-breathe, ahsp-poll]
---

# ahsp — Visual System

The product's stance is **epistemic honesty**: it never over-claims. The visual
language exists to make certainty legible and absence explicit. When this
document and `INSTRUCTIONS.md` / `docs/ui-primer.md` disagree, **the design
handoff wins**.

## Principles

- **Accent once per screen.** The blue accent (`--ahsp-accent`) marks the single
  primary action (Start scan, primary footer button) and links — nothing else.
  Two accented things on one screen is a bug. Accent is themeable via one CSS
  var (blue default · green · red); never hard-code it.
- **Render absence explicitly.** Missing `timeline` / `budget_mentioned` /
  vendor are shown as italic `#B0ABA1` "Not disclosed" / "Not named publicly" /
  "No notice published" rows — never blanked out or hidden. Absence is
  information.
- **Weight encodes certainty.** `announced` is a solid dark chip, `planned`
  outlined, `speculative` a dashed ghost. Confidence bars darken up the ladder
  so a column reads at a glance. Heavier = more confirmed. Don't flatten this.
- **Agencies are never colour-coded.** Every AgencyBadge is the same neutral
  monogram so no agency reads as more important than another.
- **Warm-neutral ground, restrained semantics.** Taupe/stone surfaces, no pure
  black or pure white anywhere. Amber = caveat, green = live, red = failure/
  budget. Colour is meaning, not decoration.

## Interaction states

Every interactive element defines all of hover / focus / disabled / loading.

- **Hover:** table row → bg `#FCFBF9` (120ms); secondary button → `#F7F6F3`;
  dropdown/source/menu row → `#FAF9F6`; hero/edge primary button →
  `filter: brightness(1.08)`; filter-chip × → bg `#E7E4DD`.
- **Focus:** the mocks ship `outline: none` and **no focus ring**. We
  **override that for accessibility**: a visible `2px` accent ring on
  `:focus-visible` (keyboard only — see `src/index.css`), leaving mouse
  interaction visually unchanged. Do not remove it.
- **Disabled / running:** buttons drop to bg `#6B6862`, opacity `.85`,
  `cursor: default` (e.g. the "Scanning…" scan button while a run is in flight).
- **Loading:** skeleton rows use the shimmer gradient
  (`linear-gradient(90deg,#ECE9E3 25%,#F5F3EF 50%,#ECE9E3 75%)`, `ahsp-shimmer`
  1.5s). Toolbars dim to `opacity:.55; pointer-events:none` while loading.

## Motion

- **Ceiling 200ms.** Row bg 120ms ease; segmented button 120ms; scan-button
  opacity 120ms; active pipeline counter colour 400ms is the single deliberate
  exception (a slow crossfade, not a transition of state).
- Named keyframes only: `ahsp-scan` (progress sweep), `ahsp-shimmer` (skeleton),
  `ahsp-breathe` (running dot), `ahsp-poll` (poll pulse).
- **Never animate error states.** Failed scans and budget-exhausted notices are
  static — motion there reads as activity where there is none.

## Typography quick reference

- Wordmark: Sans 700 15px, `-0.01em`.
- H1: Sans 700 23–27px, `-0.015em`, line-height 1.2, `text-wrap: balance`.
- Card/state heading: Sans 700 16–17px.
- Project name: Sans 700 13px `#221F1B`.
- Body: Sans 400 13–15px (15px / 1.72 for detail summary, `text-wrap: pretty`).
- Section label: Sans 500 10px, `.09–.11em`, UPPERCASE, `#A29D93`.
- Data numerals: Mono 500 12px (large readouts 17–38px).
- Timestamps: Mono 400 11.5px `#8A857C`.
- Agency code: Mono 500 9px, `.03em`, `#6B6862`.

## Anti-patterns (do not ship)

- **No gradients** as decoration (the shimmer gradient is the only exception,
  and it's functional).
- **No more than 2 font weights per screen.**
- **No emoji in UI copy.**
- **No purple-on-white**, and no accent colour outside the themeable set.
- **No custom one-off colours** — everything comes from the token table above.
- **No dense multi-column dashboards** unless explicitly asked. This is a
  focused analyst tool, not a metrics wall.
