import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createGoogleSheetSource,
  parseCsv,
  parsePoolSheet,
} from '../src/pool/google-sheet-source.mjs'
import { createTeamResolver } from '../src/pool/team-resolver.mjs'

const TEAMS = [
  ['ARI', 'Arizona Cardinals', 'NFC', 'West'],
  ['LAR', 'Los Angeles Rams', 'NFC', 'West'],
  ['SF', 'San Francisco 49ers', 'NFC', 'West'],
  ['SEA', 'Seattle Seahawks', 'NFC', 'West'],
  ['MIN', 'Minnesota Vikings', 'NFC', 'North'],
  ['PHI', 'Philadelphia Eagles', 'NFC', 'East'],
  ['TB', 'Tampa Bay Buccaneers', 'NFC', 'South'],
  ['WSH', 'Washington Commanders', 'NFC', 'East'],
  ['BUF', 'Buffalo Bills', 'AFC', 'East'],
].map(([abbreviation, name, conference, division]) => ({
  abbreviation,
  name,
  conference,
  division,
}))

const resolveTeams = createTeamResolver(TEAMS)

const SHEET_CSV = [
  '"Draft","","Current Team Breakdown","","","",""',
  '"x","","Contestant","Current Teams","Wins","Games Played","Total Win %"',
  '"x","","Commish","Seattle Seahawks","7.0","12.0","53.68%"',
  '"x","","","Phi/TB/Min/Arz","5.3","12.2",""',
  '"x","","Steve, Jr.","NFC West","8.1","12.8","60.13%"',
  '"x","","","Mystery Team","1.0","2.0",""',
  '"x","","Available Teams","","","",""',
  '"x","","Available Teams","Buffalo Bills","10.0","12.0",""',
  '"x","","","NFC C","7.4","12.5",""',
  '"x","","Unavailable (<1 game remaining)","","","",""',
  '"x","","","Washington Commanders","5.5","12.0",""',
].join('\n')

test('resolves teams, divisions, conferences, and aliased packages', () => {
  assert.deepEqual(resolveTeams('Seattle Seahawks'), ['SEA'])
  assert.deepEqual(resolveTeams('nfc  west'), ['ARI', 'LAR', 'SF', 'SEA'])
  assert.deepEqual(resolveTeams('AFC C'), ['BUF'])
  assert.deepEqual(resolveTeams('Phi/TB/Min/Arz'), ['PHI', 'TB', 'MIN', 'ARI'])
  assert.deepEqual(resolveTeams('Was/TB'), ['WSH', 'TB'])
})

test('leaves unrecognized labels and partial packages unresolved', () => {
  assert.deepEqual(resolveTeams('Mystery Team'), [])
  assert.deepEqual(resolveTeams('Phi/XYZ'), [])
})

test('parses quoted CSV fields with commas, quotes, and newlines', () => {
  assert.deepEqual(parseCsv('"a,b","say ""hi""","line\nbreak"\r\nc,,d'), [
    ['a,b', 'say "hi"', 'line\nbreak'],
    ['c', '', 'd'],
  ])
})

test('parses owners and available entries until the unavailable marker', () => {
  const fetchedAt = new Date('2026-12-13T12:00:00Z')
  const rosters = parsePoolSheet(SHEET_CSV, resolveTeams, fetchedAt)

  assert.equal(rosters.fetchedAt, fetchedAt)
  assert.deepEqual(rosters.owners, [
    {
      name: 'Commish',
      winPercentage: 0.5368,
      entries: [
        { label: 'Seattle Seahawks', teams: ['SEA'], wins: 7, gamesPlayed: 12 },
        {
          label: 'Phi/TB/Min/Arz',
          teams: ['PHI', 'TB', 'MIN', 'ARI'],
          wins: 5.3,
          gamesPlayed: 12.2,
        },
      ],
    },
    {
      name: 'Steve, Jr.',
      winPercentage: 0.6013,
      entries: [
        {
          label: 'NFC West',
          teams: ['ARI', 'LAR', 'SF', 'SEA'],
          wins: 8.1,
          gamesPlayed: 12.8,
        },
        { label: 'Mystery Team', teams: [], wins: 1, gamesPlayed: 2 },
      ],
    },
  ])
  assert.deepEqual(
    rosters.available.map((entry) => entry.label),
    ['Buffalo Bills', 'NFC C'],
  )
})

test('rejects sheets without the expected layout', () => {
  assert.throws(
    () => parsePoolSheet('"a","b"\n"c","d"', resolveTeams),
    /Current Teams/,
  )
})

test('source requests gviz CSV and reports HTTP failures', async () => {
  const requests = []
  const source = createGoogleSheetSource({
    spreadsheetId: 'sheet-id',
    sheetGid: '42',
    resolveTeams,
    fetchImpl: async (url) => {
      requests.push(url)
      return new Response('', { status: 404 })
    },
  })

  await assert.rejects(source.load(), /HTTP 404/)
  assert.deepEqual(requests, [
    'https://docs.google.com/spreadsheets/d/sheet-id/gviz/tq?tqx=out%3Acsv&gid=42',
  ])
})
