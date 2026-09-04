import { useEffect, useMemo, useState } from 'react'
import scheduleJson from './data/schedule-2026.json'
import type {
  Division,
  Matchup,
  ScheduleSnapshot,
  ScheduleWeek,
  Team,
} from './types'

const schedule = scheduleJson as ScheduleSnapshot
const STORAGE_KEY = 'nfl-schedule-viewer:selected-teams'
const DIVISION_ORDER: Division[] = ['East', 'North', 'South', 'West']
const TEAM_PACKAGES = [
  ['PHI', 'TB', 'MIN', 'ARI'],
  ['DAL', 'ATL', 'DET', 'SEA'],
  ['WSH', 'NO', 'CHI', 'LAR'],
  ['NYG', 'CAR', 'GB', 'SF'],
  ['NE', 'HOU', 'CIN', 'LV'],
  ['BUF', 'IND', 'CLE', 'DEN'],
  ['MIA', 'TEN', 'PIT', 'LAC'],
  ['NYJ', 'JAX', 'BAL', 'KC'],
] as const
const CONFERENCE_PRESETS = (['AFC', 'NFC'] as const).map((conference) => ({
  label: conference,
  teams: schedule.teams
    .filter((team) => team.conference === conference)
    .map((team) => team.abbreviation),
}))

function getLocalDate() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

function loadSelectedTeams() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(value)) return []

    const validTeams = new Set(schedule.teams.map((team) => team.abbreviation))
    return value.filter(
      (team): team is string =>
        typeof team === 'string' && validTeams.has(team),
    )
  } catch {
    return []
  }
}

function formatImportedDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}

function MatchupCell({
  matchup,
  opponent,
}: {
  matchup: Matchup
  opponent?: Team
}) {
  if (matchup.location === 'bye') {
    return (
      <td className="matchup-cell bye-cell">
        <span className="bye-label">BYE</span>
      </td>
    )
  }

  const venueLabel = matchup.location === 'away' ? '@' : 'vs'
  return (
    <td className={`matchup-cell ${matchup.location}`}>
      <span className="venue-label">{venueLabel}</span>
      <strong>{matchup.opponent}</strong>
      <span className="opponent-name">{opponent?.name}</span>
    </td>
  )
}

function App() {
  const [selectedTeams, setSelectedTeams] = useState<string[]>(loadSelectedTeams)
  const [showPastWeeks, setShowPastWeeks] = useState(false)
  const [search, setSearch] = useState('')

  const teamsByCode = useMemo(
    () => new Map(schedule.teams.map((team) => [team.abbreviation, team])),
    [],
  )

  const selectedTeamData = selectedTeams
    .map((code) => teamsByCode.get(code))
    .filter((team): team is Team => Boolean(team))

  const currentDate = getLocalDate()
  const visibleWeeks = showPastWeeks
    ? schedule.weeks
    : schedule.weeks.filter((week) => week.endsOn >= currentDate)

  const filteredTeams = schedule.teams.filter((team) => {
    const query = search.trim().toLowerCase()
    return (
      !query ||
      team.name.toLowerCase().includes(query) ||
      team.abbreviation.toLowerCase().includes(query)
    )
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedTeams))
  }, [selectedTeams])

  function toggleTeam(abbreviation: string) {
    setSelectedTeams((current) =>
      current.includes(abbreviation)
        ? current.filter((team) => team !== abbreviation)
        : [...current, abbreviation],
    )
  }

  function togglePreset(presetTeams: readonly string[]) {
    setSelectedTeams((current) => {
      const isSelected = presetTeams.every((team) => current.includes(team))

      return isSelected
        ? current.filter((team) => !presetTeams.includes(team))
        : [...new Set([...current, ...presetTeams])]
    })
  }

  function selectDivision(conference: string, division: Division) {
    const divisionTeams = schedule.teams
      .filter(
        (team) =>
          team.conference === conference && team.division === division,
      )
      .map((team) => team.abbreviation)

    setSelectedTeams((current) => [
      ...current.filter((team) => !divisionTeams.includes(team)),
      ...divisionTeams,
    ])
  }

  function renderDivision(conference: 'AFC' | 'NFC', division: Division) {
    const teams = filteredTeams.filter(
      (team) =>
        team.conference === conference && team.division === division,
    )
    if (teams.length === 0) return null

    return (
      <fieldset className="division-group" key={`${conference}-${division}`}>
        <legend>
          <button
            type="button"
            className="division-button"
            onClick={() => selectDivision(conference, division)}
            title={`Select every team in the ${conference} ${division}`}
          >
            {conference} {division}
          </button>
        </legend>
        {teams.map((team) => (
          <label className="team-option" key={team.abbreviation}>
            <input
              type="checkbox"
              checked={selectedTeams.includes(team.abbreviation)}
              onChange={() => toggleTeam(team.abbreviation)}
            />
            <span className="team-code">{team.abbreviation}</span>
            <span>{team.name}</span>
          </label>
        ))}
      </fieldset>
    )
  }

  return (
    <main>
      <section className="controls-card" aria-labelledby="team-picker-title">
        <div className="controls-heading">
          <div>
            <span className="step-number">01</span>
            <h2 id="team-picker-title">Choose teams</h2>
          </div>
          <div className="selection-actions">
            <span>{selectedTeams.length} selected</span>
            <button
              type="button"
              className="text-button"
              onClick={() =>
                setSelectedTeams(
                  filteredTeams.map((team) => team.abbreviation),
                )
              }
            >
              Select shown
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => setSelectedTeams([])}
              disabled={selectedTeams.length === 0}
            >
              Clear
            </button>
          </div>
        </div>

        <label className="search-field">
          <span className="visually-hidden">Search teams</span>
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by city, name, or abbreviation"
          />
        </label>

        <div className="package-picker">
          <span>Packages</span>
          <div className="package-list">
            {CONFERENCE_PRESETS.map((preset) => {
              const isSelected = preset.teams.every((team) =>
                selectedTeams.includes(team),
              )

              return (
                <button
                  type="button"
                  className={`package-button conference-preset${isSelected ? ' selected' : ''}`}
                  key={preset.label}
                  onClick={() => togglePreset(preset.teams)}
                  aria-pressed={isSelected}
                >
                  {preset.label}
                </button>
              )
            })}
            {TEAM_PACKAGES.map((teamPackage) => {
              const packageTeams = [...teamPackage]
              const isSelected = packageTeams.every((team) =>
                selectedTeams.includes(team),
              )

              return (
                <button
                  type="button"
                  className={`package-button${isSelected ? ' selected' : ''}`}
                  key={packageTeams.join('-')}
                  onClick={() => togglePreset(packageTeams)}
                  aria-pressed={isSelected}
                >
                  {packageTeams.join(' / ')}
                </button>
              )
            })}
          </div>
        </div>

        <div className="team-picker">
          {(['AFC', 'NFC'] as const).map((conference) => (
            <div className="conference" key={conference}>
              <h3>{conference}</h3>
              <div className="division-grid">
                {DIVISION_ORDER.map((division) =>
                  renderDivision(conference, division),
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="schedule-section" aria-labelledby="schedule-title">
        <div className="schedule-heading">
          <div>
            <span className="step-number">02</span>
            <h2 id="schedule-title">Compare schedules</h2>
          </div>
          <label className="past-toggle">
            <input
              type="checkbox"
              checked={showPastWeeks}
              onChange={(event) => setShowPastWeeks(event.target.checked)}
            />
            <span>Show past weeks</span>
          </label>
        </div>

        {selectedTeamData.length === 0 ? (
          <div className="empty-state">
            <span>↖</span>
            <h3>Your grid is ready.</h3>
            <p>Select at least one team above to start comparing schedules.</p>
          </div>
        ) : visibleWeeks.length === 0 ? (
          <div className="empty-state">
            <h3>The regular season has ended.</h3>
            <p>Turn on “Show past weeks” to review the full schedule.</p>
          </div>
        ) : (
          <div className="schedule-frame">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th scope="col" className="team-column">
                    Team
                  </th>
                  {visibleWeeks.map((week: ScheduleWeek) => (
                    <th scope="col" key={week.number}>
                      <span>WK</span>
                      {week.number}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedTeamData.map((team) => (
                  <tr key={team.abbreviation}>
                    <th scope="row" className="team-column">
                      <span className="grid-team-code">
                        {team.abbreviation}
                      </span>
                      <span>{team.name}</span>
                    </th>
                    {visibleWeeks.map((week) => {
                      const matchup = team.schedule[week.number - 1]
                      return (
                        <MatchupCell
                          key={week.number}
                          matchup={matchup}
                          opponent={
                            matchup.opponent
                              ? teamsByCode.get(matchup.opponent)
                              : undefined
                          }
                        />
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="legend" aria-label="Schedule legend">
          <span>
            <i className="legend-dot home-dot" /> Home
          </span>
          <span>
            <i className="legend-dot away-dot" /> Away
          </span>
          <span>
            <i className="legend-dot bye-dot" /> Bye
          </span>
        </div>
      </section>

      <footer>
        <span>
          Snapshot imported {formatImportedDate(schedule.importedAt)}
        </span>
        <a href={schedule.source} target="_blank" rel="noreferrer">
          Source: ESPN Schedule Grid
        </a>
      </footer>
    </main>
  )
}

export default App
