export function toggleManualTeam(manualTeams, team) {
  return manualTeams.includes(team)
    ? manualTeams.filter((manualTeam) => manualTeam !== team)
    : [...manualTeams, team]
}

export function toggleActiveGroup(activeGroupId, groupId) {
  return activeGroupId === groupId ? null : groupId
}

export function getDisplayedTeams(manualTeams, activeGroupTeams) {
  return [...new Set([...manualTeams, ...activeGroupTeams])]
}

export function isGroupSuppliedTeam(team, manualTeams, activeGroupTeams) {
  return (
    !manualTeams.includes(team) &&
    activeGroupTeams.includes(team)
  )
}

export function isNoCountMatchup(team, opponent, activeGroupTeams) {
  return (
    opponent !== null &&
    activeGroupTeams.includes(team) &&
    activeGroupTeams.includes(opponent)
  )
}
