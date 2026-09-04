export function toggleManualTeam(
  manualTeams: readonly string[],
  team: string,
): string[]

export function toggleActiveGroup(
  activeGroupId: string | null,
  groupId: string,
): string | null

export function getDisplayedTeams(
  manualTeams: readonly string[],
  activeGroupTeams: readonly string[],
): string[]

export function isGroupSuppliedTeam(
  team: string,
  manualTeams: readonly string[],
  activeGroupTeams: readonly string[],
): boolean

export function isNoCountMatchup(
  team: string,
  opponent: string | null,
  activeGroupTeams: readonly string[],
): boolean
