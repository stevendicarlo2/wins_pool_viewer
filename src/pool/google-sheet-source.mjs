// The only module that knows the pool data lives in a Google Sheet.

const ENTRY_HEADER = 'Current Teams'
const AVAILABLE_MARKER = 'Available Teams'
const END_MARKER = 'Unavailable'

export function getGoogleSheetCsvUrl(spreadsheetId, sheetGid) {
  const params = new URLSearchParams({ tqx: 'out:csv', gid: sheetGid })
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/gviz/tq?${params}`
}

export function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (inQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        inQuotes = false
      } else {
        field += character
      }
    } else if (character === '"') {
      inQuotes = true
    } else if (character === ',') {
      row.push(field)
      field = ''
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += character
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows
}

function parseNumber(value) {
  const number = Number.parseFloat((value ?? '').replace(/[,%]/g, ''))
  return Number.isFinite(number) ? number : null
}

function parsePercentage(value) {
  const number = parseNumber(value)
  return number === null ? null : Number((number / 100).toPrecision(12))
}

function findEntryHeader(rows) {
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const columnIndex = rows[rowIndex].findIndex(
      (cell) => cell.trim() === ENTRY_HEADER,
    )
    if (columnIndex > 0) return { rowIndex, columnIndex }
  }
  return null
}

export function parsePoolSheet(csvText, resolveTeams, fetchedAt = new Date()) {
  const rows = parseCsv(csvText)
  const header = findEntryHeader(rows)
  if (!header) {
    throw new Error(
      `Could not find the "${ENTRY_HEADER}" column in the pool spreadsheet.`,
    )
  }

  const entryColumn = header.columnIndex
  const ownerColumn = entryColumn - 1
  const owners = []
  const available = []
  let target = null

  for (const row of rows.slice(header.rowIndex + 1)) {
    const ownerCell = (row[ownerColumn] ?? '').trim()
    const entryCell = (row[entryColumn] ?? '').trim()

    if (ownerCell.startsWith(END_MARKER) || entryCell.startsWith(END_MARKER)) {
      break
    }

    if (ownerCell === AVAILABLE_MARKER) {
      target = available
    } else if (ownerCell) {
      const owner = {
        name: ownerCell,
        winPercentage: parsePercentage(row[entryColumn + 3]),
        entries: [],
      }
      owners.push(owner)
      target = owner.entries
    }

    if (entryCell && target) {
      target.push({
        label: entryCell,
        teams: resolveTeams(entryCell),
        wins: parseNumber(row[entryColumn + 1]),
        gamesPlayed: parseNumber(row[entryColumn + 2]),
      })
    }
  }

  if (owners.length === 0) {
    throw new Error('The pool spreadsheet did not list any contestants.')
  }

  return { owners, available, fetchedAt }
}

export function createGoogleSheetSource({
  spreadsheetId,
  sheetGid,
  resolveTeams,
  fetchImpl = (...args) => fetch(...args),
}) {
  const url = getGoogleSheetCsvUrl(spreadsheetId, sheetGid)

  return {
    async load(signal) {
      const response = await fetchImpl(url, { signal, cache: 'no-store' })
      if (!response.ok) {
        throw new Error(
          `The pool spreadsheet request failed (HTTP ${response.status}).`,
        )
      }
      return parsePoolSheet(await response.text(), resolveTeams)
    },
  }
}
