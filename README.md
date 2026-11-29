# Husbandometrics

Popularity rankings for male 2D characters, measured from public sources.

Around a hundred characters, ranked by a weighted mean of four live readings. Nothing on the
board is estimated, sampled, or filled in: when a source cannot be read it is
marked "Not measured" and left out of the total rather than counted as zero.

> **Status:** frozen. The weekly refresh no longer runs, so the board shows the last snapshot, taken on 12 October 2026.

## Quick start

```bash
npm install
npm run dev            # Vite on :3000, reads the committed public/rankings.json
```

That is the whole thing. The board ships as a file, so nothing needs to be
running behind it.

To rebuild the data yourself:

```bash
cp .env.example .env.local   # every value is optional
npm run snapshot             # reads all four sources; ~5 min warm, ~22 cold
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :3000 |
| `npm run snapshot` | Read every source, write `public/rankings.json` |
| `npm run server` | Hono API on :3001, for developing against live reads |
| `npm run build` | `tsc && vite build` |
| `npm run lint` | `tsc --noEmit` over client and server |
| `npm run check` | Scoring and snapshot-store self-checks |

## Deployment

Static. The board is a weekly measurement with no per-visitor state and no
writes, so there is no API in production:

1. `npm run snapshot` reads every source, writing `public/rankings.json`,
   appending to `data/snapshots.json`, and updating `data/tags.json`. The
   workflow that ran it every Monday (`.github/workflows/refresh-rankings.yml`)
   is a GitHub Action and does not run on GitLab, and the repo has no
   `.gitlab-ci.yml`, so it runs only when someone starts it by hand.
2. Commit the three files. The host redeploys on the push.
3. The page fetches `/rankings.json`.

This also sidesteps the shape of the work. A cold read takes about four minutes,
which no serverless request timeout tolerates — Netlify allows 30 seconds for a
synchronous or scheduled function, and a background function returns 202 without
serving a response.

`netlify.toml` is included. Any static host works.

The Hono API in `server/` is still there and still runs (`npm run server`), but
production does not use it. Point `VITE_RANKINGS_URL` at `/api/rankings` to
develop against live reads instead of the file.

## Data sources

All four are read live and none needs an API key.

| Source | Counts | Applies to |
| --- | --- | --- |
| AniList | character favourites | anime, manga |
| MyAnimeList | character favourites | anime, manga |
| AO3 | works under the canonical character tag | all |
| Danbooru | posts under the character tag | all |

AniList and MyAnimeList catalogue anime and manga only. They do return a figure
for some game characters through tie-in manga, but that measures catalogue
coverage rather than popularity, so both are treated as not applicable to game
characters — who are scored on AO3 and Danbooru.

## Scoring

Each source is scored against the highest reading on the board for that source,
on a log scale:

```
score = 100 * log1p(value) / log1p(peak)
```

100 means "the most measured on this source", not "the maximum possible". The
counts are heavy-tailed — the top AniList character has roughly 200× the
favourites of the median tracked one — so a linear scale would leave everyone
below the top few indistinguishable, and a fixed divisor would need re-tuning
every time a franchise blows up.

The total is the weighted mean over the sources that returned a reading, with the
weights renormalised across them (`WEIGHT_ANILIST` and friends in `.env`). A
character measured by fewer than two sources is left off the board: one reading
is not a ranking.

## Who is on the board

Anime and manga characters are pulled from AniList's favourites ranking and
filtered to male characters — no hand-picking. Game characters come from a short
curated list in `server/data/gameRoster.ts`, because AniList and MyAnimeList do
not catalogue games and auto-discovery would erase every gacha character. That
list decides who is covered; it never supplies their numbers.

## Ops

- **Scheduled refresh** — `node-cron`, Mondays 04:00 UTC. Disable with
  `DISABLE_JOBS=true`, or trigger manually with `POST /api/rankings/refresh`
  (guard it with `REFRESH_TOKEN` plus the `x-refresh-token` header).
- **Caching** — Upstash Redis when `UPSTASH_REDIS_REST_URL` and
  `UPSTASH_REDIS_REST_TOKEN` are set, otherwise an in-process TTL cache. Six
  hours by default (`CACHE_TTL_SECONDS`).
- **Rate limiting** — 100 requests/min on `/api/*`, Upstash-backed when
  configured.
- **Tag cache** — `data/tags.json`, committed. Half of an AO3 read is spent
  asking which tag a character is filed under, and that answer changes about
  never. Remembering it takes a refresh from ~22 minutes to ~5. A stale tag
  returns nothing and is re-resolved on the spot, and every refresh re-checks
  each remembered tag against the character's names, dropping one that names
  someone else.
- **History** — `data/snapshots.json`, committed. One row per character per
  refresh, capped at two years, deduplicated per day so a hand-triggered refresh
  cannot weight that day twice. This is what trend and the history chart read.
- **Database (optional)** — Drizzle with Turso or PlanetScale, used instead of
  the file when `DATABASE_PROVIDER` is set. Not needed for the static deploy.
- **Upstream limits** — AO3 is paced at one request per 1.2s with backoff and
  throttles aggressively. MyAnimeList's board is paced at one per 1.1s, and is
  read once per refresh rather than once per character.

## Structure

```
src/
  App.tsx
  components/   Board, Masthead, Controls, Spread, Band, Listing,
                DetailPanel, HistoryChart, Methodology, Colophon
  lib/          board-context, board, remeasured, methodology, i18n, search, history, images
  types/        Character, ScoreBreakdown, METRIC_SOURCES
server/
  index.ts
  config/env.ts
  data/gameRoster.ts
  db/           client, repository, fileStore, schema/{sqlite,mysql}
  services/     aggregator, fetchers/{anilist,mal,ao3,danbooru,http,tagMatch}
  tasks/scheduler.ts
  utils/metrics.ts
scripts/
  build-snapshot.ts     writes public/rankings.json
data/snapshots.json     committed history
data/tags.json          remembered upstream tag names
public/rankings.json    what production serves
.github/workflows/      weekly refresh
```

## Design

The board is set as the character-popularity results page of a Japanese manga
weekly, printed in two colours on newsprint: *measured, not voted*. The top three
get a manga-panel spread, fourth to tenth a band, and everyone else a dense
listing. Every entry shows which sources measured that character, and each
profile prints the raw upstream figures and the arithmetic behind the total so a
reader can check it. Conventions are in `CLAUDE.md`.

## Known gaps

- **MyAnimeList covers the top 1,000 of its favourites board.** That spans the
  whole roster today; anyone outside the window reads `null`. Raise
  `MAL_TOP_CHARACTERS` if it starts costing readings.
- **Three game characters have no portrait** (Alhaitham, Blade, Wriothesley);
  AniList has no entry for them, so a generated monogram stands in.
- **Trend needs two refreshes.** The first snapshot has nothing to compare
  against, so every character reads STABLE until the second weekly run.
- **Scores are relative, so a missing source moves everyone.** If the character
  holding the peak on a source fails to read that week, the peak drops and every
  other score on that source rises. Week-over-week movement is not purely
  popularity — check the provenance dots before trusting an arrow.
- **History before 2026-10-09 was read under wrong tags for 37 characters.**
  The tag cache was trusted outright until then, and 51 remembered tags named
  someone else: Luffy was counted under a two-post tag and sat 93rd. Their
  history steps on that day for reasons of method. The rows store scores, not
  the counts behind them, so they can't be recomputed; instead the day is
  recorded in `src/lib/remeasured.ts`, the chart marks it, and those characters
  carry 再 in place of a trend arrow until their next reading.

## Not built

Listed so nobody has to read the code to find out: character comparison, user
accounts, watchlists, notifications, OG image generation, embeddable widgets,
admin dashboard, a mobile app, and dark mode (the board is print, light only).
Multi-language (EN/JP/KR/CN), CSV export, and search over names, aliases, and
franchises do exist.
