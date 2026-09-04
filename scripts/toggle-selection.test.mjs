import assert from 'node:assert/strict'
import test from 'node:test'
import { toggleSelection } from '../src/toggle-selection.mjs'

test('toggleSelection deselects a fully selected group', () => {
  assert.deepEqual(
    toggleSelection(['BUF', 'MIA', 'NE', 'NYJ', 'PHI'], [
      'BUF',
      'MIA',
      'NE',
      'NYJ',
    ]),
    ['PHI'],
  )
})

test('toggleSelection selects a group that is not fully selected', () => {
  assert.deepEqual(
    toggleSelection(['BUF', 'PHI'], ['BUF', 'MIA', 'NE', 'NYJ']),
    ['BUF', 'PHI', 'MIA', 'NE', 'NYJ'],
  )
})
