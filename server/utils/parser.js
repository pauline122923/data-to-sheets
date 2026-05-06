const { parse } = require('csv-parse/sync')
const XLSX = require('xlsx')

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tiff', 'tif', 'heic'])

async function parseFile(file) {
  const ext = file.originalname.split('.').pop().toLowerCase()
  if (IMAGE_EXTS.has(ext) || file.mimetype.startsWith('image/')) {
    const { parseImage } = require('./imageParser')
    return parseImage(file)
  }
  if (ext === 'xlsx' || ext === 'xls') return parseExcel(file.buffer)
  if (ext === 'json') return parseJSON(file.buffer.toString('utf-8'))
  return parseCSV(file.buffer.toString('utf-8'))
}

function parseExcel(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true })
  const sheet = wb.Sheets[wb.SheetNames[0]]
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
  if (!data.length) throw new Error('Empty spreadsheet')
  const headers = data[0].map(String)
  const rows = data.slice(1).map(row => {
    const obj = {}
    headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? row[i] : '' })
    return obj
  })
  return { headers, rows }
}

function parseCSV(text) {
  const firstLine = text.split('\n')[0]
  const tabs = (firstLine.match(/\t/g) || []).length
  const commas = (firstLine.match(/,/g) || []).length
  const delimiter = tabs > commas ? '\t' : ','
  const records = parse(text, { delimiter, skip_empty_lines: true, trim: true, relax_column_count: true })
  if (!records.length) throw new Error('No data found')
  const headers = records[0].map(String)
  const rows = records.slice(1).map(row => {
    const obj = {}
    headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? row[i] : '' })
    return obj
  })
  return { headers, rows }
}

function parseJSON(text) {
  const data = JSON.parse(text)
  const arr = Array.isArray(data) ? data : [data]
  if (!arr.length) throw new Error('Empty JSON array')
  const headers = [...new Set(arr.flatMap(Object.keys))]
  const rows = arr.map(item => {
    const obj = {}
    headers.forEach(h => { obj[h] = item[h] !== undefined ? item[h] : '' })
    return obj
  })
  return { headers, rows }
}

async function parseText(text) {
  const trimmed = text.trim()
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) return parseJSON(trimmed)
  return parseCSV(trimmed)
}

module.exports = { parseFile, parseText }
