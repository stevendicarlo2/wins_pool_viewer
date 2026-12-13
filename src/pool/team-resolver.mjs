const PACKAGE_ALIASES = {
  ARZ: 'ARI',
  WAS: 'WSH',
}

function normalize(value) {
  return value.trim().replace(/\s+/g, ' ').toUpperCase()
}

export function createTeamResolver(teams) {
  const labels = new Map()
  const codes = new Set(teams.map((team) => team.abbreviation))

  function add(label, teamCodes) {
    labels.set(normalize(label), teamCodes)
  }

  for (const team of teams) {
    add(team.name, [team.abbreviation])
    add(team.abbreviation, [team.abbreviation])
  }

  for (const conference of new Set(teams.map((team) => team.conference))) {
    const conferenceTeams = teams.filter(
      (team) => team.conference === conference,
    )
    const conferenceCodes = conferenceTeams.map((team) => team.abbreviation)
    add(conference, conferenceCodes)
    add(`${conference} C`, conferenceCodes)

    for (const division of new Set(
      conferenceTeams.map((team) => team.division),
    )) {
      add(
        `${conference} ${division}`,
        conferenceTeams
          .filter((team) => team.division === division)
          .map((team) => team.abbreviation),
      )
    }
  }

  return function resolveTeams(label) {
    const known = labels.get(normalize(label))
    if (known) return [...known]

    const parts = label.split('/').map(normalize)
    if (parts.length < 2) return []

    const packageCodes = parts.map((part) => PACKAGE_ALIASES[part] ?? part)
    return packageCodes.every((code) => codes.has(code))
      ? [...new Set(packageCodes)]
      : []
  }
}
