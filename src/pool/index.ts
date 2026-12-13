import scheduleJson from '../data/schedule-2026.json'
import type { ScheduleSnapshot } from '../types'
import { createGoogleSheetSource } from './google-sheet-source.mjs'
import { createTeamResolver } from './team-resolver.mjs'
import type { PoolDataSource } from './types'

export type { PoolDataSource, PoolEntry, PoolOwner, PoolRosters } from './types'
export { usePoolRosters } from './usePoolRosters'

const resolveTeams = createTeamResolver(
  (scheduleJson as ScheduleSnapshot).teams,
)

// Swap this to change where pool data comes from; UI code is unaffected.
export const poolDataSource: PoolDataSource = createGoogleSheetSource({
  spreadsheetId: '1KgQY8NIJcHbtIGdNiQh-2imcBbzGFy3HF-wnCKOu0t0',
  sheetGid: '967374834',
  resolveTeams,
})
