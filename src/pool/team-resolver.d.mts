export interface ResolvableTeam {
  abbreviation: string
  name: string
  conference: string
  division: string
}

/** Maps an entry label (team, division, conference, or package) to team codes. */
export type TeamResolver = (label: string) => string[]

export function createTeamResolver(
  teams: readonly ResolvableTeam[],
): TeamResolver
