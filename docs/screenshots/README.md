# Screenshots

Place the captured PNGs here so the paths in the root `README.md` resolve:

- `chart.png` — Chart view (light, desktop 1280×800)
- `today.png` — Today / waypoints
- `horizons.png` — Horizons goals
- `board.png` — Vision board
- `review.png` — Weekly review

Capture with Playwright, e.g.:

```
npx playwright screenshot https://diorwachira.github.io/long-chart/ docs/screenshots/chart.png --viewport-size=1280,800
```

Also capture one dark-mode shot (`--color-scheme=dark`) and one mobile shot
(`--viewport-size=390,844`) for the design docs.
