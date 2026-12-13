// Source-agnostic wins pool model. UI code depends only on these types, never
// on how a data source obtains them.

export interface PoolEntry {
  label: string
  /** Team abbreviations covered by this entry; empty when unrecognized. */
  teams: string[]
  wins: number | null
  gamesPlayed: number | null
}

export interface PoolOwner {
  name: string
  /** Fraction between 0 and 1. */
  winPercentage: number | null
  entries: PoolEntry[]
}

export interface PoolRosters {
  owners: PoolOwner[]
  available: PoolEntry[]
  fetchedAt: Date
}

export interface PoolDataSource {
  load(signal?: AbortSignal): Promise<PoolRosters>
}
