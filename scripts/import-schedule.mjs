import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TEAM_METADATA, WEEK_END_DATES } from './schedule-data.mjs'

const SOURCE_URL = 'https://www.espn.com/nfl/schedulegrid'
const DEFAULT_OUTPUT = fileURLToPath(
  new URL('../src/data/schedule-2026.json', import.meta.url),
)

function decodeHtml(value) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:x27|39);/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractScheduleRows(html) {
  const tables = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)]
  const scheduleTable = tables
    .map(([table]) => table)
    .find((table) => /NFL Schedule Grid/i.test(table))

  if (!scheduleTable) {
    throw new Error('Could not find the NFL Schedule Grid table in the HTML.')
  }

  return [...scheduleTable.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map(([, row]) =>
      [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(
        ([, cell]) => decodeHtml(cell),
      ),
    )
    .filter((row) => row.length > 0)
}

function parseMatchup(value, week) {
  if (value === 'BYE') {
    return { week, opponent: null, location: 'bye' }
  }

  const isAway = value.startsWith('@')
  const opponent = isAway ? value.slice(1) : value

  if (!(opponent in TEAM_METADATA)) {
    throw new Error(`Unknown opponent "${opponent}" in week ${week}.`)
  }

  return {
    week,
    opponent,
    location: isAway ? 'away' : 'home',
  }
}

function validateTeams(teams) {
  const expectedCodes = Object.keys(TEAM_METADATA).sort()
  const actualCodes = teams.map((team) => team.abbreviation).sort()

  if (JSON.stringify(actualCodes) !== JSON.stringify(expectedCodes)) {
    throw new Error(
      `Expected teams ${expectedCodes.join(', ')}, received ${actualCodes.join(', ')}.`,
    )
  }

  const teamsByCode = new Map(teams.map((team) => [team.abbreviation, team]))

  for (const team of teams) {
    if (team.schedule.length !== 18) {
      throw new Error(`${team.abbreviation} does not have 18 schedule entries.`)
    }

    const byeCount = team.schedule.filter(
      (matchup) => matchup.location === 'bye',
    ).length
    if (byeCount !== 1) {
      throw new Error(`${team.abbreviation} has ${byeCount} bye weeks.`)
    }

    for (const matchup of team.schedule) {
      if (!matchup.opponent) continue

      const opponent = teamsByCode.get(matchup.opponent)
      const reciprocal = opponent?.schedule[matchup.week - 1]
      const expectedLocation = matchup.location === 'home' ? 'away' : 'home'

      if (
        reciprocal?.opponent !== team.abbreviation ||
        reciprocal.location !== expectedLocation
      ) {
        throw new Error(
          `${team.abbreviation} week ${matchup.week} is not reciprocal with ${matchup.opponent}.`,
        )
      }
    }
  }
}

export function buildSnapshot(html, importedAt = new Date().toISOString()) {
  const rows = extractScheduleRows(html)
  const header = rows.find((row) => row[0] === 'TEAM')

  if (
    !header ||
    header.length !== 19 ||
    header.slice(1).some((value, index) => value !== String(index + 1))
  ) {
    throw new Error('Expected a TEAM header followed by weeks 1 through 18.')
  }

  const teams = rows
    .filter((row) => row.length === 19 && row[0] in TEAM_METADATA)
    .map(([abbreviation, ...matchups]) => {
      const [name, conference, division] = TEAM_METADATA[abbreviation]

      return {
        abbreviation,
        name,
        conference,
        division,
        schedule: matchups.map((matchup, index) =>
          parseMatchup(matchup, index + 1),
        ),
      }
    })

  validateTeams(teams)

  return {
    season: 2026,
    source: SOURCE_URL,
    importedAt,
    weeks: WEEK_END_DATES.map((endsOn, index) => ({
      number: index + 1,
      label: `Week ${index + 1}`,
      endsOn,
    })),
    teams,
  }
}

async function main() {
  const [, , inputArg, outputArg] = process.argv
  if (!inputArg) {
    throw new Error(
      'Usage: npm run import:schedule -- <saved-espn-html> [output-json]',
    )
  }

  const inputPath = path.resolve(inputArg)
  const outputPath = outputArg ? path.resolve(outputArg) : DEFAULT_OUTPUT
  const html = await readFile(inputPath, 'utf8')
  const snapshot = buildSnapshot(html)

  await mkdir(path.dirname(outputPath), { recursive: true })
  await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`)
  console.log(
    `Imported ${snapshot.teams.length} teams and ${snapshot.weeks.length} weeks to ${outputPath}`,
  )
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : ''
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
