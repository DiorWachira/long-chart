# The Long Chart

A personal life-planning app drawn as an expedition chart: todos are waypoints on
today's route, 1–10 year plans are concentric horizon rings, and the vision board
pins the ports of call.

## Run

It's a static site — no build, no dependencies, $0.

- Open `index.html` directly in a browser, or
- serve the folder: `npx serve .` / `python -m http.server`

Data lives in your browser's `localStorage`; nothing leaves the machine.

## Features

- **Chart** — SVG rings for years 1–10 with progress arcs; centre shows today's date and open waypoints.
- **Today** — todo list with add / complete / delete.
- **Horizons** — one goal + progress slider per year, 1 through 10.
- **Board** — vision board pins (image URL + caption).
- Light/dark theme (follows system by default, toggle in the header), responsive down to 375 px.
- First-run welcome + 5-step guided tour (spotlight coach marks, n/N progress, Back/Next/Finish/×, ←/→/Esc, focus trap, replay with `?`).
- Sample waypoints, horizons and pins seeded for new users; **Reset** in the footer restores them.
- Keyboard shortcuts: `1`–`4` switch views, `?` replays the tour.
- Data tools in the footer: export/import JSON, reset.
- SVG favicon (the chart mark) on the browser tab.

## Design

See `docs/DESIGN.md`. Concept: vintage nautical charts and expedition maps — ink on
aged paper, hairline rules, one harbour-red signal colour. References: Moleskine
travel journals, Things 3, Notion, Bauhaus wayfinding typography.

## Deploy

GitHub Pages (static). Push to `main` and the site is live at
`https://diorwachira.github.io/long-chart/`.
