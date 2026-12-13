import type { PoolEntry, PoolRosters } from './pool'
import { AVAILABLE_GROUP_ID, getOwnerGroupId } from './pool-groups'
import TeamOption from './TeamOption'
import GroupOption from './GroupOption'

export interface SelectableTeamGroup {
  id: string
}

interface EntrySelectionProps {
  manualTeams: readonly string[]
  activeGroupId: string | null
  activeGroupTeams: readonly string[]
  /** Favorited team codes and group ids. */
  favorites: readonly string[]
  findTeamGroup: (teams: readonly string[]) => SelectableTeamGroup | null
  onToggleTeam: (team: string) => void
  onToggleGroup: (groupId: string) => void
  onToggleFavorite: (id: string) => void
}

interface PoolRostersSectionProps extends EntrySelectionProps {
  rosters: PoolRosters | null
  isLoading: boolean
  error: string | null
  onRefresh: () => void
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
  favorites,
  findTeamGroup,
  onToggleTeam,
  onToggleGroup,
  onToggleFavorite,
}: EntrySelectionProps & {
  id: string
  entry: PoolEntry
}) {
  const stats = (
    <span className="pool-option-stats">{formatRecord(entry)}</span>
  )

  if (entry.teams.length === 1) {
    const [team] = entry.teams

    return (
      <TeamOption
        className="pool-option"
        id={id}
        code={team}
        name={entry.label}
        checked={manualTeams.includes(team)}
        isPinned={activeGroupTeams.includes(team)}
        isFavorite={favorites.includes(team)}
        onToggle={() => onToggleTeam(team)}
        onToggleFavorite={() => onToggleFavorite(team)}
      >
        {stats}
      </TeamOption>
    )
  }

  const group = findTeamGroup(entry.teams)

  return (
    <GroupOption
      className="pool-option"
      id={id}
      label={entry.label}
      checked={group !== null && activeGroupId === group.id}
      isFavorite={group !== null && favorites.includes(group.id)}
      onToggle={group ? () => onToggleGroup(group.id) : undefined}
      onToggleFavorite={group ? () => onToggleFavorite(group.id) : undefined}
      title={
        group
          ? entry.teams.join(', ')
          : 'This entry does not match a known group'
      }
    >
      {stats}
    </GroupOption>
  )
}

function RosterGroup({
  idPrefix,
  title,
  meta,
  groupId,
  entries,
  ...selectionProps
}: EntrySelectionProps & {
  idPrefix: string
  title: string
  meta: string
  groupId: string
  entries: PoolEntry[]
}) {
  const isActive = selectionProps.activeGroupId === groupId
  const hasTeams = entries.some((entry) => entry.teams.length > 0)

  return (
    <fieldset className="division-group">
      <legend className="pool-legend">
        <button
          type="button"
          className={`division-button${isActive ? ' selected' : ''}`}
          onClick={() => selectionProps.onToggleGroup(groupId)}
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
            {...selectionProps}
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
