import { buildExcel } from '../_shared/excelBuilder.js'

export async function onRequestPost({ request }) {
  try {
    const { headers, rows, columnTypes, sheetName } = await request.json()
    const data = buildExcel({ headers, rows, columnTypes, sheetName: sheetName || 'Data' })

    return new Response(data, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="data.xlsx"',
      },
    })
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 })
  }
}
