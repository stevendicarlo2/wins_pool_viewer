import { useEffect, useMemo, useState } from 'react'
import scheduleJson from './data/schedule-2026.json'
import PoolRostersSection from './PoolRosters'
import TeamOption from './TeamOption'
import GroupOption from './GroupOption'
import FavoriteButton from './FavoriteButton'
import { poolDataSource, usePoolRosters } from './pool'
import { buildPoolGroups, isPoolGroupId } from './pool-groups'
import {
  getDisplayedTeams,
  isNoCountMatchup,
  toggleActiveGroup,
  toggleManualTeam,
} from './selection-state.mjs'
import type {
  Conference,
  Division,
  Matchup,
  ScheduleSnapshot,
  ScheduleWeek,
  Team,
} from './types'

const schedule = scheduleJson as ScheduleSnapshot
const LEGACY_SELECTED_TEAMS_KEY = 'nfl-schedule-viewer:selected-teams'
const MANUAL_TEAMS_KEY = 'nfl-schedule-viewer:manual-teams'
const FAVORITES_KEY = 'nfl-schedule-viewer:favorites'
const ACTIVE_GROUP_KEY = 'nfl-schedule-viewer:active-group'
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

interface TeamGroup {
  id: string
  label: string
  teams: string[]
  kind: 'conference' | 'division' | 'package'
}

const CONFERENCE_GROUPS: TeamGroup[] = (['AFC', 'NFC'] as const).map(
  (conference) => ({
    id: `conference:${conference.toLowerCase()}`,
    label: conference,
    teams: schedule.teams
      .filter((team) => team.conference === conference)
      .map((team) => team.abbreviation),
    kind: 'conference',
  }),
)
const DIVISION_GROUPS: TeamGroup[] = (['AFC', 'NFC'] as const).flatMap(
  (conference) =>
    DIVISION_ORDER.map((division) => ({
      id: `division:${conference.toLowerCase()}-${division.toLowerCase()}`,
      label: `${conference} ${division}`,
      teams: schedule.teams
        .filter(
          (team) =>
            team.conference === conference && team.division === division,
        )
        .map((team) => team.abbreviation),
      kind: 'division',
    })),
)
const PACKAGE_GROUPS: TeamGroup[] = TEAM_PACKAGES.map((teamPackage, index) => ({
  id: `package:${index + 1}`,
  label: teamPackage.join(' / '),
  teams: [...teamPackage],
  kind: 'package',
}))
const TEAM_GROUPS = [
  ...CONFERENCE_GROUPS,
  ...DIVISION_GROUPS,
  ...PACKAGE_GROUPS,
]
const GROUPS_BY_ID = new Map(TEAM_GROUPS.map((group) => [group.id, group]))

function findTeamGroup(teams: readonly string[]) {
  return (
    TEAM_GROUPS.find(
      (group) =>
        group.teams.length === teams.length &&
        teams.every((team) => group.teams.includes(team)),
    ) ?? null
  )
}

function getLocalDate() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

function parseStoredTeams(value: string | null) {
  try {
    const parsedValue = JSON.parse(value ?? '[]')
    if (!Array.isArray(parsedValue)) return []

    const validTeams = new Set(schedule.teams.map((team) => team.abbreviation))
    return [
      ...new Set(
        parsedValue.filter(
          (team): team is string =>
            typeof team === 'string' && validTeams.has(team),
        ),
      ),
    ]
  } catch {
    return []
  }
}

function loadManualTeams() {
  const storedManualTeams = localStorage.getItem(MANUAL_TEAMS_KEY)
  return parseStoredTeams(
    storedManualTeams ?? localStorage.getItem(LEGACY_SELECTED_TEAMS_KEY),
  )
}

function loadFavorites() {
  try {
    const parsedValue = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]')
    if (!Array.isArray(parsedValue)) return []

    const validTeams = new Set(schedule.teams.map((team) => team.abbreviation))
    return [
      ...new Set(
        parsedValue.filter(
          (id): id is string =>
            typeof id === 'string' &&
            (validTeams.has(id) || GROUPS_BY_ID.has(id)),
        ),
      ),
    ]
  } catch {
    return []
  }
}

function loadActiveGroupId() {
  try {
    const value = JSON.parse(localStorage.getItem(ACTIVE_GROUP_KEY) ?? 'null')
    return typeof value === 'string' &&
      (GROUPS_BY_ID.has(value) || isPoolGroupId(value))
      ? value
      : null
  } catch {
    return null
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
  noCount,
}: {
  matchup: Matchup
  opponent?: Team
  noCount: boolean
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
    <td
      className={`matchup-cell ${matchup.location}${noCount ? ' no-count-cell' : ''}`}
    >
      <span className="venue-label">{venueLabel}</span>
      <strong>{matchup.opponent}</strong>
      <span className="opponent-name">{opponent?.name}</span>
    </td>
  )
}

function App() {
  const [manualTeams, setManualTeams] = useState<string[]>(loadManualTeams)
  const [favorites, setFavorites] = useState<string[]>(loadFavorites)
  const [activeGroupId, setActiveGroupId] = useState<string | null>(
    loadActiveGroupId,
  )
  const [showPastWeeks, setShowPastWeeks] = useState(false)
  const pool = usePoolRosters(poolDataSource)

  const teamsByCode = useMemo(
    () => new Map(schedule.teams.map((team) => [team.abbreviation, team])),
    [],
  )
  const groupTeamsById = useMemo(() => {
    const poolGroups = pool.rosters ? buildPoolGroups(pool.rosters) : []
    return new Map<string, readonly string[]>([
      ...TEAM_GROUPS.map((group) => [group.id, group.teams] as const),
      ...poolGroups.map((group) => [group.id, group.teams] as const),
    ])
  }, [pool.rosters])

  const activeGroupTeams = groupTeamsById.get(activeGroupId ?? '') ?? []
  const displayedTeams = getDisplayedTeams(manualTeams, activeGroupTeams)
  const selectedTeamData = displayedTeams
    .map((code) => teamsByCode.get(code))
    .filter((team): team is Team => Boolean(team))
    .sort((left, right) => left.name.localeCompare(right.name))

  const currentDate = getLocalDate()
  const visibleWeeks = showPastWeeks
    ? schedule.weeks
    : schedule.weeks.filter((week) => week.endsOn >= currentDate)

  useEffect(() => {
    localStorage.setItem(MANUAL_TEAMS_KEY, JSON.stringify(manualTeams))
  }, [manualTeams])

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    localStorage.setItem(ACTIVE_GROUP_KEY, JSON.stringify(activeGroupId))
  }, [activeGroupId])

  useEffect(() => {
    if (
      pool.rosters &&
      activeGroupId &&
      isPoolGroupId(activeGroupId) &&
      !groupTeamsById.has(activeGroupId)
    ) {
      setActiveGroupId(null)
    }
  }, [pool.rosters, activeGroupId, groupTeamsById])

  function toggleTeam(abbreviation: string) {
    setManualTeams((current) => toggleManualTeam(current, abbreviation))
  }

  function toggleFavorite(favoriteId: string) {
    setFavorites((current) => toggleManualTeam(current, favoriteId))
  }

  function toggleGroup(groupId: string) {
    setActiveGroupId((current) => toggleActiveGroup(current, groupId))
  }

  function renderDivision(conference: Conference, division: Division) {
    const teams = schedule.teams.filter(
      (team) =>
        team.conference === conference && team.division === division,
    )
    const divisionGroup = DIVISION_GROUPS.find(
      (group) => group.label === `${conference} ${division}`,
    )
    if (!divisionGroup) return null

    const isActive = activeGroupId === divisionGroup.id

    return (
      <fieldset className="division-group" key={`${conference}-${division}`}>
        <legend className="division-legend">
          <button
            type="button"
            className={`division-button${isActive ? ' selected' : ''}`}
            onClick={() => toggleGroup(divisionGroup.id)}
            title={`${isActive ? 'Deactivate' : 'Activate'} the ${conference} ${division} group`}
            aria-pressed={isActive}
          >
            {conference} {division}
          </button>
          <FavoriteButton
            name={divisionGroup.label}
            isFavorite={favorites.includes(divisionGroup.id)}
            onToggle={() => toggleFavorite(divisionGroup.id)}
          />
        </legend>
        {teams.map((team) => (
          <TeamOption
            key={team.abbreviation}
            id={`team-${team.abbreviation}`}
            code={team.abbreviation}
            name={team.name}
            checked={manualTeams.includes(team.abbreviation)}
            isPinned={activeGroupTeams.includes(team.abbreviation)}
            isFavorite={favorites.includes(team.abbreviation)}
            onToggle={() => toggleTeam(team.abbreviation)}
            onToggleFavorite={() => toggleFavorite(team.abbreviation)}
          />
        ))}
      </fieldset>
    )
  }

  return (
    <main>
      <section className="controls-card" aria-labelledby="team-picker-title">
        <div className="controls-heading">
          <div>
            <h2 id="team-picker-title">Choose teams</h2>
          </div>
          <div className="selection-actions">
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setManualTeams(
                  schedule.teams.map((team) => team.abbreviation),
                )
                setActiveGroupId(null)
              }}
            >
              Select all
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setManualTeams([])
                setActiveGroupId(null)
              }}
              disabled={manualTeams.length === 0 && activeGroupId === null}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="team-picker">
          {(['AFC', 'NFC'] as const).map((conference) => {
            const conferenceGroup = CONFERENCE_GROUPS.find(
              (group) => group.label === conference,
            )
            if (!conferenceGroup) return null

            const isActive = activeGroupId === conferenceGroup.id

            return (
              <div className="conference" key={conference}>
                <h3>
                  <button
                    type="button"
                    className={`conference-button${isActive ? ' selected' : ''}`}
                    onClick={() => toggleGroup(conferenceGroup.id)}
                    title={`${isActive ? 'Deactivate' : 'Activate'} the ${conference} group`}
                    aria-pressed={isActive}
                  >
                    {conference}
                  </button>
                </h3>
                <div className="division-grid">
                  {DIVISION_ORDER.map((division) =>
                    renderDivision(conference, division),
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div className="package-picker">
          <span>Packages</span>
          <div className="package-list">
            {[...CONFERENCE_GROUPS, ...PACKAGE_GROUPS].map((group) => {
              const isActive = activeGroupId === group.id
              const kindClass =
                group.kind === 'conference' ? ' conference-preset' : ''

              return (
                <span className="package-item" key={group.id}>
                  <button
                    type="button"
                    className={`package-button${kindClass}${isActive ? ' selected' : ''}`}
                    onClick={() => toggleGroup(group.id)}
                    aria-pressed={isActive}
                  >
                    {group.label}
                  </button>
                  <FavoriteButton
                    name={group.label}
                    isFavorite={favorites.includes(group.id)}
                    onToggle={() => toggleFavorite(group.id)}
                  />
                </span>
              )
            })}
          </div>
        </div>
      </section>

      <PoolRostersSection
        rosters={pool.rosters}
        isLoading={pool.isLoading}
        error={pool.error}
        manualTeams={manualTeams}
        activeGroupId={activeGroupId}
        activeGroupTeams={activeGroupTeams}
        findTeamGroup={findTeamGroup}
        onRefresh={pool.refresh}
        onToggleTeam={toggleTeam}
        onToggleGroup={toggleGroup}
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
      />

      <section className="schedule-section" aria-labelledby="schedule-title">
        <div className="schedule-heading">
          <div>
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
                {selectedTeamData.map((team) => {
                  const isActiveGroupMember = activeGroupTeams.includes(
                    team.abbreviation,
                  )

                  return (
                    <tr key={team.abbreviation}>
                      <th
                        scope="row"
                        className={`team-column${isActiveGroupMember ? ' active-group-member' : ''}`}
                      >
                        <span className="grid-team-heading">
                          <FavoriteButton
                            name={team.name}
                            isFavorite={favorites.includes(team.abbreviation)}
                            onToggle={() => toggleFavorite(team.abbreviation)}
                          />
                          <span>
                            <span className="grid-team-code">
                              {team.abbreviation}
                            </span>
                            <span>{team.name}</span>
                          </span>
                        </span>
                      </th>
                      {visibleWeeks.map((week) => {
                        const matchup = team.schedule[week.number - 1]
                        return (
                          <MatchupCell
                            key={week.number}
                            matchup={matchup}
                            noCount={isNoCountMatchup(
                              team.abbreviation,
                              matchup.opponent,
                              activeGroupTeams,
                            )}
                            opponent={
                              matchup.opponent
                                ? teamsByCode.get(matchup.opponent)
                                : undefined
                            }
                          />
                        )
                      })}
                    </tr>
                  )
                })}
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
          <span>
            <i className="legend-swatch no-count-swatch" /> No count
          </span>
        </div>
      </section>

      <section className="favorites-section" aria-labelledby="favorites-title">
        <div className="controls-heading">
          <div>
            <h2 id="favorites-title">Favorites</h2>
          </div>
          <div className="selection-actions">
            <button
              type="button"
              className="text-button"
              onClick={() => setFavorites([])}
              disabled={favorites.length === 0}
            >
              Clear
            </button>
          </div>
        </div>
        {favorites.length === 0 ? (
          <p className="favorites-empty">
            Click ☆ next to any team, division, or package to save it here.
          </p>
        ) : (
          <div className="favorites-list">
            {favorites.map((favoriteId) => {
              const team = teamsByCode.get(favoriteId)
              if (team) {
                return (
                  <TeamOption
                    key={favoriteId}
                    id={`favorite-${favoriteId}`}
                    code={team.abbreviation}
                    name={team.name}
                    checked={manualTeams.includes(team.abbreviation)}
                    isPinned={activeGroupTeams.includes(team.abbreviation)}
                    isFavorite
                    onToggle={() => toggleTeam(team.abbreviation)}
                    onToggleFavorite={() => toggleFavorite(favoriteId)}
                  />
                )
              }

              const group = GROUPS_BY_ID.get(favoriteId)
              if (!group) return null

              return (
                <GroupOption
                  key={favoriteId}
                  id={`favorite-${favoriteId}`}
                  label={group.label}
                  checked={activeGroupId === group.id}
                  isFavorite
                  onToggle={() => toggleGroup(group.id)}
                  onToggleFavorite={() => toggleFavorite(favoriteId)}
                  title={group.teams.join(', ')}
                />
              )
            })}
          </div>
        )}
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
