import type { PoolOwner, PoolRosters } from './pool'

export interface PoolGroup {
  id: string
  label: string
  teams: string[]
}

const POOL_GROUP_PREFIX = 'pool:'
export const AVAILABLE_GROUP_ID = `${POOL_GROUP_PREFIX}available`

export function isPoolGroupId(groupId: string) {
  return groupId.startsWith(POOL_GROUP_PREFIX)
}

export function getOwnerGroupId(owner: PoolOwner) {
  return `${POOL_GROUP_PREFIX}owner:${encodeURIComponent(owner.name)}`
}

function getEntriesTeams(entries: PoolOwner['entries']) {
  return [...new Set(entries.flatMap((entry) => entry.teams))]
}

export function buildPoolGroups(rosters: PoolRosters): PoolGroup[] {
  return [
    ...rosters.owners.map((owner) => ({
      id: getOwnerGroupId(owner),
      label: owner.name,
      teams: getEntriesTeams(owner.entries),
    })),
    {
      id: AVAILABLE_GROUP_ID,
      label: 'Available',
      teams: getEntriesTeams(rosters.available),
    },
  ]
}
