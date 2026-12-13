# NFL Schedule Viewer

A local React app for comparing selected teams across the 2026 NFL regular-season schedule.

## Run locally

```bash
npm install
npm run dev
```

The app opens through Vite and reads the checked-in schedule snapshot from
`src/data/schedule-2026.json`.

## Pool rosters

The "Pool rosters" section lists each contestant's current entries and the
available entries. The browser loads this data live from the
[NFL Wins Pool 2026 spreadsheet](https://docs.google.com/spreadsheets/d/1KgQY8NIJcHbtIGdNiQh-2imcBbzGFy3HF-wnCKOu0t0/edit?gid=967374834)
each time the page loads or you click Refresh. Nothing is stored locally. The
sheet must remain viewable by anyone with the link.

Data access is isolated from the UI in `src/pool/`:

| File | Role |
| --- | --- |
| `types.ts` | Source-agnostic roster model and the `PoolDataSource` interface |
| `google-sheet-source.mjs` | Fetches and parses the spreadsheet's CSV |
| `team-resolver.mjs` | Maps team, division, conference, and package labels to team codes |
| `usePoolRosters.ts` | React hook for loading, error, and refresh state |
| `index.ts` | Chooses the active `PoolDataSource` |

To load pool data from somewhere else, implement `PoolDataSource` and select
it in `src/pool/index.ts`; the UI does not need to change.

## Refresh the schedule snapshot

Save ESPN's schedule grid HTML, then run the importer:

```bash
curl -L --compressed -A "Mozilla/5.0" \
  https://www.espn.com/nfl/schedulegrid \
  -o schedulegrid.html

npm run import:schedule -- schedulegrid.html
```

The importer validates the 32 teams, 18 weeks, bye counts, opponents, and
reciprocal home/away matchups before replacing the checked-in snapshot.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and build the production app |
| `npm test` | Run importer and pool data tests |
| `npm run import:schedule -- <html-file>` | Rebuild the 2026 JSON snapshot |

