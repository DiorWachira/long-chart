# Screenshots

The root `README.md` currently references hand-drawn SVG illustrations of each
view (`chart.svg`, `today.svg`, `horizons.svg`, `board.svg`, `review.svg`) because
no headless browser is available in the build environment.

To swap in real captures, save PNGs here as `chart.png`, `today.png`,
`horizons.png`, `board.png`, `review.png` and update the extensions in the
README, e.g.:

```
npx playwright screenshot https://diorwachira.github.io/long-chart/ docs/screenshots/chart.png --viewport-size=1280,800
```

Also capture one dark-mode shot (`--color-scheme=dark`) and one mobile shot
(`--viewport-size=390,844`) for the design docs.
