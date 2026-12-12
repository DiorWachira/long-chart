# The Long Chart

A personal life-planning app drawn as an expedition chart: todos are waypoints on
today's route, 1–10 year plans are concentric horizon rings, and the vision board
pins the ports of call.

Live at **https://diorwachira.github.io/long-chart/**

## Screenshots

![Chart view](docs/screenshots/chart.svg)
![Today / waypoints](docs/screenshots/today.svg)
![Horizons](docs/screenshots/horizons.svg)
![Vision board](docs/screenshots/board.svg)
![Weekly review](docs/screenshots/review.svg)

> These are hand-drawn SVG illustrations of each view. To replace them with real
> captures, run e.g. Playwright on your machine:
> `npx playwright screenshot https://diorwachira.github.io/long-chart/ docs/screenshots/chart.png --viewport-size=1280,800`
> (repeat per tab, plus one dark-mode `--color-scheme=dark` and one 390 px mobile shot).

## Run

It's a static site — no build, no dependencies, $0.

- Open `index.html` directly in a browser, or
- serve the folder: `npx serve .` / `python -m http.server`

Data lives in your browser's `localStorage`; nothing leaves the machine.

## Features

- **Chart** — SVG horizon rings for years 1–10 with progress arcs drawn from the primary goal of each year; click or keyboard-focus a ring to open that horizon. Compass rose, meridian ticks, legend, screen-reader list alternative, empty state.
- **Today** — waypoint list with add, inline edit, complete, archive (with restore / delete-forever), optional due dates with overdue marking, and a link picker to tie a waypoint to a horizon year.
- **Horizons** — multiple goals per year with one ★ primary (drives the chart arc), progress sliders, measurable target + target date, and milestones/notes per year.
- **Review** — weekly view of completed, missed (overdue), and carried-over waypoints.
- **Board** — vision board pins (image URL + caption).
- Light/dark theme (follows system by default, toggle in the header), responsive down to 375 px.
- First-run welcome + 5-step guided tour (spotlight coach marks, n/N progress, Back/Next/Finish/×, ←/→/Esc, focus trap, replay with `?`).
- Sample waypoints, horizons and pins seeded for new users; **Reset** in the footer restores them.
- Keyboard shortcuts: `1`–`5` switch views, `n` quick-adds a waypoint, `?` replays the tour.
- Data tools in the footer: export/import JSON, reset; visible "Saved ✓" indicator on every change.
- Installable PWA: web app manifest + service worker caching the app shell for offline use.
- SVG favicon (the chart mark) on the browser tab.

## Tests

Dependency-free smoke tests (markup wiring, manifest, service worker, core-loop handlers):

```
node --test test/shell.test.js
```

## Design

See `docs/DESIGN.md`. Concept: vintage nautical charts and expedition maps — ink on
aged paper over a world-map ground, hairline rules, one harbour-red signal colour.
References: Moleskine travel journals, Things 3, Todoist, Notion, Milanote,
Bauhaus wayfinding typography, NN/g onboarding guidance.

## Deploy

GitHub Pages (static), default branch `main`. Push to `main` and the site is live at
`https://diorwachira.github.io/long-chart/`.
