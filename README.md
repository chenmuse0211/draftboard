# DraftBoard — Fearless Draft BP Organizer + Macro Scouting Board

Plan a best-of-five **Fearless Draft** and scout an opponent's macro tendencies on one screen —
with the sample size printed next to every number, so a 4/5 streak never masquerades as a tendency.

![DraftBoard screenshot](assets/screenshot.png)

## Why

Fearless Draft (picked champions are locked for both teams for the rest of the series) turns a Bo5
into a resource-allocation problem: by Game 4, 30 champions are gone. Coaches juggle that in
spreadsheets while scouting reports quote percentages with no `n` attached. DraftBoard puts both
problems in one static page:

- **Draft organizer** — official 20-step draft order, Games 1–5 tabs, fearless locks enforced and
  listed before you draft, suggested bans from the opponent's comfort pool, undo / auto-fill /
  copy-summary / JSON export-import, state saved in `localStorage`.
- **Macro scouting** — first drake / Herald / tower / blood, early invades, lane swaps, blind-pick
  rate, side splits, gold@15, game length, comfort picks by role. Filter by opponent, patch, side
  and window (full sample / last 40 / 20 / 10).
- **Honest statistics** — every rate shows `n`, a Wilson 95% interval, and a Bayesian-shrunk
  estimate (pulled toward the league baseline). Insights are ranked by shrunk effect × sample
  weight, with a High/Medium/Low reliability badge. Shrink the window to 10 games and watch the
  intervals widen and the ranking reshuffle — that's the point.

## Run it

No build step, no dependencies, no network calls. Either open `index.html` directly, or serve it:

```bash
cd draftboard
python3 -m http.server 8000   # then open http://localhost:8000
```

Deploy anywhere static files work (GitHub Pages, Netlify, Vercel, S3, …): publish the folder as-is.

Click **▶ Load demo series** to see Games 1–2 completed and Game 3 ready with 20 champions locked.

## Data — synthetic by design

All six teams, players and 576 match records are **fictional**, generated deterministically in the
browser from a fixed seed (`js/data.js`, mulberry32). Same dataset on every load, fully offline,
nothing to scrape and no API keys. Each team has hidden "true" tendencies; the UI estimates them
from the generated matches, which is exactly why uncertainty is shown.

To use real data later, replace `generateMatches()` in `js/data.js` with your own export that
returns the same record shape — the statistics layer (`js/logic.js`) doesn't care where rows come from.

## Tests

```bash
node tests/logic.test.js   # 23 assertions, zero dependencies
```

Covers draft-order shape, fearless lock semantics (picks lock, bans don't), placement validation,
Wilson intervals, shrinkage, insight ranking (big sample beats small streak) and dataset determinism.

## Project layout

```
index.html        page shell
css/styles.css    dark board theme, responsive
js/logic.js       pure draft + statistics logic (browser & Node)
js/data.js        champion pool + seeded synthetic dataset
js/app.js         UI rendering and interactions
tests/            node tests for logic.js / data.js
docs/             demo script for video walkthrough
assets/           screenshot
```

## Roadmap

- Import real match exports (CSV/JSON) behind the same record shape
- Series planner: pre-plan pick allocation across Games 1–5 under fearless constraints
- Counter-pick notes per role matchup, also n-aware
- Shareable series links (state in URL hash)

## License

[MIT](LICENSE).

## Disclaimer

Unofficial fan-made planning tool. Not affiliated with or endorsed by Riot Games. League of Legends
champion names are used nominatively for draft planning; all scouting data shown is fictional.
