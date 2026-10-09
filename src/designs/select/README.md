# Select: saved for Waifumetrics

A dark character-select board: a wall of portraits at native sharpness, and a
sticky "stage" showing whoever the cursor is on, with their rank, vertical name
and the full arithmetic. It was one of three directions prototyped for
Husbandometrics in October 2026. Husbandometrics shipped the Magazine
direction; this one was kept for Waifumetrics.

## See it running

This branch still has every prototype and the design switcher:

```bash
git switch waifumetrics/select-design
npm install
npm run dev     # http://localhost:3000/?design=select
```

## What to carry over

The folder itself (`src/designs/select/`), plus what it leans on outside it:

| Dependency | Where | Notes |
| --- | --- | --- |
| Board state | `src/lib/board-context.tsx` | `useBoard()`: data, filters, search, CSV, derived figures |
| Derivations | `src/lib/board.ts` | `arithmeticFor`, `readingSeries`, `formatCount`, last-week ranks, peaks |
| Methodology copy | `src/lib/methodology.ts` | `METHODOLOGY`, `SOURCE_NOTES` |
| Types | `src/types/index.ts` | `Character`, `METRIC_SOURCES`, `SourceType`, `TimePeriod`, `Trend` |
| i18n, images | `src/lib/i18n.tsx`, `src/lib/images.ts` | `useTranslation`, `LANGUAGE_LABELS`, `characterImage`, `handleImageError` |
| Font loader | `src/lib/useStylesheet.ts` | Mona Sans + Dela Gothic One, loaded on mount |
| Tokens | `tailwind.config.js` | the `sel` colour namespace, plus `sel-sans` and `sel-jp` font families |
| Page ground | `index.css` | the `html[data-design='select']` rules: background, `color-scheme: dark`, focus ring, `::selection` |

Without the design switcher, move the `html[data-design='select']` rules onto
`html` and `body` directly.

## Husbandometrics-specific bits to change

- Brand: `Chrome.tsx` (wordmark) and the page title.
- Copy: `strings.ts` → `intro` says "male characters", in all four languages.
- Roster: the data pipeline filters AniList to male characters, and
  `server/data/gameRoster.ts` lists male game characters. Neither lives in
  this folder.

The design itself carries no gender assumptions: portraits, names, ranks and
sources render the same way.
