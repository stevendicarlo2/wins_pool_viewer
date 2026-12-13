import type { PoolEntry, PoolRosters } from './pool'
import { AVAILABLE_GROUP_ID, getOwnerGroupId } from './pool-groups'

export interface SelectableTeamGroup {
  id: string
}

interface PoolRostersSectionProps {
  rosters: PoolRosters | null
  isLoading: boolean
  error: string | null
  manualTeams: readonly string[]
  activeGroupId: string | null
  activeGroupTeams: readonly string[]
  findTeamGroup: (teams: readonly string[]) => SelectableTeamGroup | null
  onRefresh: () => void
  onToggleTeam: (team: string) => void
  onToggleGroup: (groupId: string) => void
}

function formatStat(value: number) {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function formatRecord({ wins, gamesPlayed }: PoolEntry) {
  if (wins === null || gamesPlayed === null) return '–'
  return `${formatStat(wins)}-${formatStat(gamesPlayed - wins)}`
}

function formatPercentage(value: number | null) {
  return value === null ? '–' : `${(value * 100).toFixed(1)}%`
}

function formatTime(value: Date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(value)
}

function EntryOption({
  id,
  entry,
  manualTeams,
  activeGroupId,
  activeGroupTeams,
  findTeamGroup,
  onToggleTeam,
  onToggleGroup,
}: {
  id: string
  entry: PoolEntry
  manualTeams: readonly string[]
  activeGroupId: string | null
  activeGroupTeams: readonly string[]
  findTeamGroup: (teams: readonly string[]) => SelectableTeamGroup | null
  onToggleTeam: (team: string) => void
  onToggleGroup: (groupId: string) => void
}) {
  const stats = (
    <span className="pool-option-stats">{formatRecord(entry)}</span>
  )

  if (entry.teams.length === 1) {
    const [team] = entry.teams

    return (
      <label className="team-option pool-option">
        <input
          id={id}
          type="checkbox"
          checked={manualTeams.includes(team)}
          onChange={() => onToggleTeam(team)}
        />
        <span className="pin-slot">
          {activeGroupTeams.includes(team) && (
            <span
              className="group-pin"
              role="img"
              aria-label="Included by active group"
              title="Included by active group"
            >
              📌
            </span>
          )}
        </span>
        <span className="team-option-label">
          <span className="team-code">{team}</span>
          <span>{entry.label}</span>
          {stats}
        </span>
      </label>
    )
  }

  const group = findTeamGroup(entry.teams)
  const isActive = group !== null && activeGroupId === group.id

  return (
    <label
      className="team-option pool-option"
      title={group ? entry.teams.join(', ') : 'This entry does not match a known group'}
    >
      <input
        id={id}
        type="checkbox"
        checked={isActive}
        disabled={!group}
        onChange={() => group && onToggleGroup(group.id)}
      />
      <span className="pin-slot" />
      <span className="team-option-label">
        <span className="team-code pool-option-group">{entry.label}</span>
        {stats}
      </span>
    </label>
  )
}

function RosterGroup({
  idPrefix,
  title,
  meta,
  groupId,
  entries,
  activeGroupId,
  ...optionProps
}: {
  idPrefix: string
  title: string
  meta: string
  groupId: string
  entries: PoolEntry[]
  activeGroupId: string | null
  manualTeams: readonly string[]
  activeGroupTeams: readonly string[]
  findTeamGroup: (teams: readonly string[]) => SelectableTeamGroup | null
  onToggleTeam: (team: string) => void
  onToggleGroup: (groupId: string) => void
}) {
  const isActive = activeGroupId === groupId
  const hasTeams = entries.some((entry) => entry.teams.length > 0)

  return (
    <fieldset className="division-group">
      <legend className="pool-legend">
        <button
          type="button"
          className={`division-button${isActive ? ' selected' : ''}`}
          onClick={() => optionProps.onToggleGroup(groupId)}
          disabled={!hasTeams}
          title={`${isActive ? 'Deactivate' : 'Activate'} ${title}`}
          aria-pressed={isActive}
        >
          {title}
        </button>
        <span>{meta}</span>
      </legend>
      {entries.length === 0 ? (
        <p className="pool-empty">None</p>
      ) : (
        entries.map((entry, index) => (
          <EntryOption
            key={`${entry.label}-${index}`}
            id={`${idPrefix}-${index}`}
            entry={entry}
            activeGroupId={activeGroupId}
            {...optionProps}
          />
        ))
      )}
    </fieldset>
  )
}

export default function PoolRostersSection({
  rosters,
  isLoading,
  error,
  onRefresh,
  ...groupProps
}: PoolRostersSectionProps) {
  return (
    <section className="pool-section" aria-labelledby="pool-title">
      <div className="controls-heading">
        <div>
          <span className="step-number">02</span>
          <h2 id="pool-title">Pool rosters</h2>
        </div>
        <div className="selection-actions">
          {rosters && !isLoading && (
            <span>Updated {formatTime(rosters.fetchedAt)}</span>
          )}
          {isLoading && <span>Loading…</span>}
          <button
            type="button"
            className="text-button"
            onClick={onRefresh}
            disabled={isLoading}
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="pool-message pool-error" role="alert">
          <span>Couldn’t load pool data: {error}</span>
          <button
            type="button"
            className="text-button"
            onClick={onRefresh}
            disabled={isLoading}
          >
            Retry
          </button>
        </div>
      )}

      {!rosters && isLoading && (
        <div className="pool-message">Loading pool data…</div>
      )}

      {rosters && (
        <div className="pool-layout">
          <div className="pool-grid">
            {[...rosters.owners]
              .sort(
                (left, right) =>
                  (right.winPercentage ?? -1) - (left.winPercentage ?? -1),
              )
              .map((owner, index) => (
                <RosterGroup
                  key={owner.name}
                  idPrefix={`pool-owner-${index}`}
                  title={owner.name}
                  meta={formatPercentage(owner.winPercentage)}
                  groupId={getOwnerGroupId(owner)}
                  entries={owner.entries}
                  {...groupProps}
                />
              ))}
          </div>
          <div className="pool-available">
            <RosterGroup
              idPrefix="pool-available"
              title="Available"
              meta={`${rosters.available.length} entries`}
              groupId={AVAILABLE_GROUP_ID}
              entries={rosters.available}
              {...groupProps}
            />
          </div>
        </div>
      )}
    </section>
  )
}
