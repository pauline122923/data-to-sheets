import * as XLSX from 'xlsx'

const FMT = {
  currency: '"$"#,##0.00',
  percent:  '0.00%',
  float:    '#,##0.00',
  integer:  '#,##0',
  date:     'yyyy-mm-dd',
}

export function buildExcel({ headers, rows, columnTypes, sheetName }) {
  const aoa = [
    headers,
    ...rows.map(row => headers.map(h => {
      const v = row[h]
      if (columnTypes[h] === 'date' && typeof v === 'string' && v) {
        const d = new Date(v)
        return isNaN(d) ? v : d
      }
      return v === null || v === undefined ? '' : v
    })),
  ]

  const ws = XLSX.utils.aoa_to_sheet(aoa)

  // Column widths
  ws['!cols'] = headers.map((h, i) => {
    const maxLen = Math.max(h.length, ...rows.slice(0, 100).map(r => String(r[h] ?? '').length))
    return { wch: Math.min(Math.max(maxLen + 4, 10), 40) }
  })

  // Freeze header row
  ws['!freeze'] = { xSplit: 0, ySplit: 1 }

  // Auto filter
  if (headers.length) {
    ws['!autofilter'] = { ref: `A1:${XLSX.utils.encode_col(headers.length - 1)}1` }
  }

  // Number formats per column
  headers.forEach((h, ci) => {
    const fmt = FMT[columnTypes[h]]
    if (!fmt) return
    for (let ri = 1; ri <= rows.length; ri++) {
      const addr = XLSX.utils.encode_cell({ r: ri, c: ci })
      if (ws[addr] && ws[addr].v !== '') {
        ws[addr].z = fmt
        if (!ws[addr].t || ws[addr].t === 's') ws[addr].t = 'n'
      }
    }
  })

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName || 'Data')

  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
}
