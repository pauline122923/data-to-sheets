const ExcelJS = require('exceljs')

const NUM_FMT = {
  currency: '"$"#,##0.00',
  percent: '0.00%',
  float: '#,##0.00',
  integer: '#,##0',
  date: 'yyyy-mm-dd',
  phone: '@',
}

async function buildExcel({ headers, rows, columnTypes, sheetName }) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'DataToSheets'
  wb.created = new Date()

  const sheet = wb.addWorksheet(sheetName)

  sheet.addRow(headers)
  const headerRow = sheet.getRow(1)
  headerRow.height = 22
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } }
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false }
    cell.border = { bottom: { style: 'medium', color: { argb: 'FF2E5DA6' } } }
  })

  rows.forEach((row, idx) => {
    const values = headers.map(h => {
      const v = row[h]
      const type = columnTypes[h]
      if (type === 'date' && typeof v === 'string' && v) {
        const d = new Date(v)
        return isNaN(d) ? v : d
      }
      return v === null || v === undefined ? '' : v
    })

    const excelRow = sheet.addRow(values)

    if (idx % 2 === 1) {
      excelRow.eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F7FF' } }
      })
    }

    excelRow.eachCell((cell, colNum) => {
      const type = columnTypes[headers[colNum - 1]]
      if (NUM_FMT[type]) cell.numFmt = NUM_FMT[type]
      cell.alignment = { vertical: 'middle' }
    })
  })

  headers.forEach((h, i) => {
    const col = sheet.getColumn(i + 1)
    const maxLen = Math.max(h.length, ...rows.slice(0, 100).map(r => String(r[h] ?? '').length))
    col.width = Math.min(Math.max(maxLen + 4, 10), 40)
  })

  sheet.views = [{ state: 'frozen', ySplit: 1 }]
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } }

  return wb.xlsx.writeBuffer()
}

module.exports = { buildExcel }
