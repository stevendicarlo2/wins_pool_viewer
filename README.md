# NFL Schedule Viewer

A local React app for comparing selected teams across the 2026 NFL regular-season schedule.

## Run locally

```bash
npm install
npm run dev
```

The app opens through Vite and reads the checked-in schedule snapshot from
`src/data/schedule-2026.json`.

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
| `npm test` | Run importer tests |
| `npm run import:schedule -- <html-file>` | Rebuild the 2026 JSON snapshot |

