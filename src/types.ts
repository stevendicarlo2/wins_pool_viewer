export type Conference = 'AFC' | 'NFC'
export type Division = 'East' | 'North' | 'South' | 'West'
export type MatchupLocation = 'home' | 'away' | 'bye'

export interface Matchup {
  week: number
  opponent: string | null
  location: MatchupLocation
}

export interface Team {
  abbreviation: string
  name: string
  conference: Conference
  division: Division
  schedule: Matchup[]
}

export interface ScheduleWeek {
  number: number
  label: string
  endsOn: string
}

export interface ScheduleSnapshot {
  season: number
  source: string
  importedAt: string
  weeks: ScheduleWeek[]
  teams: Team[]
}

