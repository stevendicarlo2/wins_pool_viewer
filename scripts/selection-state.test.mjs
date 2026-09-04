import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getDisplayedTeams,
  isGroupSuppliedTeam,
  isNoCountMatchup,
  toggleActiveGroup,
  toggleManualTeam,
} from '../src/selection-state.mjs'

test('activating and replacing groups preserves manual selections', () => {
  const manualTeams = ['PHI', 'BUF']
  const firstGroup = ['PHI', 'DAL', 'NYG', 'WSH']
  const secondGroup = ['BUF', 'MIA', 'NE', 'NYJ']

  const firstGroupId = toggleActiveGroup(null, 'division:nfc-east')
  assert.equal(firstGroupId, 'division:nfc-east')
  assert.deepEqual(getDisplayedTeams(manualTeams, firstGroup), [
    'PHI',
    'BUF',
    'DAL',
    'NYG',
    'WSH',
  ])

  const secondGroupId = toggleActiveGroup(firstGroupId, 'division:afc-east')
  assert.equal(secondGroupId, 'division:afc-east')
  assert.deepEqual(getDisplayedTeams(manualTeams, secondGroup), [
    'PHI',
    'BUF',
    'MIA',
    'NE',
    'NYJ',
  ])
})

test('clicking the active group deactivates it without changing manual teams', () => {
  const manualTeams = ['PHI']
  const activeGroupId = toggleActiveGroup(
    'division:nfc-east',
    'division:nfc-east',
  )

  assert.equal(activeGroupId, null)
  assert.deepEqual(getDisplayedTeams(manualTeams, []), ['PHI'])
})

test('a group-supplied team can become manual and return to group-supplied', () => {
  const activeGroupTeams = ['BUF', 'MIA', 'NE', 'NYJ']
  let manualTeams = []

  assert.equal(
    isGroupSuppliedTeam('BUF', manualTeams, activeGroupTeams),
    true,
  )

  manualTeams = toggleManualTeam(manualTeams, 'BUF')
  assert.equal(
    isGroupSuppliedTeam('BUF', manualTeams, activeGroupTeams),
    false,
  )

  manualTeams = toggleManualTeam(manualTeams, 'BUF')
  assert.equal(
    isGroupSuppliedTeam('BUF', manualTeams, activeGroupTeams),
    true,
  )
})

test('displayed membership remains separate from explicit active-group state', () => {
  const manualTeams = ['BUF', 'MIA', 'NE', 'NYJ']
  const activeGroupId = null

  assert.equal(activeGroupId, null)
  assert.deepEqual(getDisplayedTeams(manualTeams, []), manualTeams)
})

test('a matchup is no-count only when both teams belong to the active group', () => {
  const activeGroupTeams = ['BUF', 'MIA', 'NE', 'NYJ']

  assert.equal(isNoCountMatchup('BUF', 'MIA', activeGroupTeams), true)
  assert.equal(isNoCountMatchup('MIA', 'BUF', activeGroupTeams), true)
  assert.equal(isNoCountMatchup('BUF', 'PHI', activeGroupTeams), false)
  assert.equal(isNoCountMatchup('PHI', 'BUF', activeGroupTeams), false)
  assert.equal(isNoCountMatchup('BUF', null, activeGroupTeams), false)
  assert.equal(isNoCountMatchup('BUF', 'MIA', []), false)
})
