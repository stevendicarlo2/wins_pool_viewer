import assert from 'node:assert/strict'
import test from 'node:test'
import { extractScheduleRows } from './import-schedule.mjs'

test('extractScheduleRows reads text from the schedule grid table', () => {
  const html = `
    <table><tr><td>Other table</td></tr></table>
    <table class="tablehead">
      <tr><td colspan="19">NFL Schedule Grid</td></tr>
      <tr><td>TEAM</td><td>1</td><td>2</td></tr>
      <tr><td><strong>ARI</strong></td><td>@LAC</td><td>SEA&nbsp;</td></tr>
    </table>
  `

  assert.deepEqual(extractScheduleRows(html), [
    ['NFL Schedule Grid'],
    ['TEAM', '1', '2'],
    ['ARI', '@LAC', 'SEA'],
  ])
})

test('extractScheduleRows rejects HTML without the schedule grid', () => {
  assert.throws(
    () => extractScheduleRows('<html><table><tr><td>No data</td></tr></table></html>'),
    /Could not find the NFL Schedule Grid table/,
  )
})

