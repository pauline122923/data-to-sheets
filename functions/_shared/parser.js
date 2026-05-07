import * as XLSX from 'xlsx'
import { parse } from 'csv-parse/sync'

const IMAGE_EXTS = new Set(['png','jpg','jpeg','gif','webp','bmp','tiff','tif','heic'])

export async function parseFile(file, apiKey) {
  const ext = file.name.split('.').pop().toLowerCase()
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)

  if (IMAGE_EXTS.has(ext) || file.type.startsWith('image/')) {
    const { parseImage } = await import('./imageParser.js')
    return parseImage(file, bytes, apiKey)
  }
  if (ext === 'xlsx' || ext === 'xls') return parseExcel(bytes)
  if (ext === 'json') return parseJSON(new TextDecoder().decode(bytes))
  return parseCSV(new TextDecoder().decode(bytes))
}

function parseExcel(bytes) {
  const wb = XLSX.read(bytes, { type: 'array', cellDates: true })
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

export async function parseText(text) {
  const trimmed = text.trim()
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) return parseJSON(trimmed)
  return parseCSV(trimmed)
}
