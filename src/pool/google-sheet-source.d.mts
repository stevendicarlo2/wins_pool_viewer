import type { PoolDataSource, PoolRosters } from './types'
import type { TeamResolver } from './team-resolver.mjs'

export function getGoogleSheetCsvUrl(
  spreadsheetId: string,
  sheetGid: string,
): string

export function parseCsv(text: string): string[][]

export function parsePoolSheet(
  csvText: string,
  resolveTeams: TeamResolver,
  fetchedAt?: Date,
): PoolRosters

export function createGoogleSheetSource(options: {
  spreadsheetId: string
  sheetGid: string
  resolveTeams: TeamResolver
  fetchImpl?: typeof fetch
}): PoolDataSource
