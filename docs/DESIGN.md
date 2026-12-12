# Design — The Long Chart

## Intent
A personal planning tool for tasks, 1–10 year plans and vision boards, presented
as one coherent artifact: an expedition chart of a life. The why: long-term goals
usually die in spreadsheets; drawing them as a chart makes them feel like a route
already begun.

## Concept
"The Long Chart" — vintage nautical chart / expedition map. Todos are waypoints,
yearly plans are concentric horizon rings, the vision board is a set of pinned
ports. Every screen keeps the chart-room language: hairline rules, dashed rings,
stamp-like labels, tabular figures.

## Palette (one job per colour)
- `--paper` #f6f1e6 — aged chart paper (light) / #171d22 (dark)
- `--ink` #22303a — chart ink for text and rings
- `--signal` #b3402a — harbour red: due items, active states, primary actions only
- `--sea` #3e6b6f — progress arcs and secondary accents
- `--hairline` #d8cfbc — rules and borders

## Type
Two families: a serif display (Iowan/Palatino/Georgia) for headings and ring
labels' numerals feel, system sans for body. Tabular numerals for all figures.

## Layout
Single masthead with tab nav (Chart / Today / Horizons / Board); one panel per
view, max width 960px; the chart is a single SVG with rings at fixed radii.

## References
- Vintage nautical charts & expedition maps (structure, rings, rhumb feel)
- Moleskine travel journals (paper, ink, stamp aesthetic)
- Things 3 (calm todo density), Notion (quiet panels), Todoist (waypoint-style quick add)
- Milanote / Pinterest (vision-board pin grids)
- Bauhaus wayfinding (clear signage typography)
- NN/g onboarding guidance (opt-in first-run tour, coach marks with spotlight cut-out, n/N progress, keyboard support) — implemented as the 5-step tour replayable with `?`

## Non-goals
No accounts, no backend, no sync — localStorage only. No charts/analytics beyond
the horizon rings.
