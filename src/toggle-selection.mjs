export function toggleSelection(current, presetTeams) {
  const isSelected = presetTeams.every((team) => current.includes(team))

  return isSelected
    ? current.filter((team) => !presetTeams.includes(team))
    : [...new Set([...current, ...presetTeams])]
}
