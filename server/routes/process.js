const express = require('express')
const router = express.Router()
const multer = require('multer')
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } })
const { parseFile, parseText } = require('../utils/parser')
const { detectTypes } = require('../utils/typeDetector')
const { cleanData } = require('../utils/cleaner')
const { buildExcel } = require('../utils/excelBuilder')
const { aiEnhanceTypes } = require('../utils/aiDetector')
const Anthropic = require('@anthropic-ai/sdk')

router.post('/parse', upload.single('file'), async (req, res) => {
  try {
    let rawData
    if (req.file) {
      rawData = await parseFile(req.file)
    } else if (req.body.text) {
      rawData = await parseText(req.body.text)
    } else {
      return res.status(400).json({ error: 'No data provided' })
    }

    if (!rawData.rows.length) return res.status(400).json({ error: 'No rows found in data' })

    const isImage = !!(req.file && req.file.mimetype.startsWith('image/'))
    const ruleTypes = detectTypes(rawData.headers, rawData.rows)
    const { types: columnTypes, aiUsed } = await aiEnhanceTypes(rawData.headers, rawData.rows, ruleTypes)
    const cleaned = cleanData(rawData.rows, columnTypes)
    res.json({ headers: rawData.headers, rows: cleaned, columnTypes, aiUsed: aiUsed || isImage, imageExtracted: isImage })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.post('/generate-excel', async (req, res) => {
  try {
    const { headers, rows, columnTypes, sheetName } = req.body
    const buffer = await buildExcel({ headers, rows, columnTypes, sheetName: sheetName || 'Data' })
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename="data.xlsx"')
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/transform', async (req, res) => {
  try {
    const { headers, rows, columnTypes, instruction } = req.body
    if (!instruction?.trim()) return res.status(400).json({ error: 'No instruction provided' })
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(400).json({ error: 'ANTHROPIC_API_KEY is required for AI instructions.' })
    }

    const MAX_ROWS = 500
    const rowsToSend = rows.slice(0, MAX_ROWS)
    const hasMore = rows.length > MAX_ROWS

    const client = new Anthropic()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 8096,
      system: 'You are a data transformation assistant. You transform datasets according to user instructions. Always return valid JSON — nothing else.',
      messages: [{
        role: 'user',
        content: `Transform this dataset according to the instruction below.

Instruction: "${instruction}"

Dataset (${rowsToSend.length} rows):
${JSON.stringify(rowsToSend)}

Return a JSON object with exactly two keys:
{
  "description": "one sentence describing what you changed",
  "rows": [ ...the full transformed array of row objects, same keys as input... ]
}`,
      }],
    })

    const text = response.content[0].text.trim()
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('AI returned an unexpected response — try rephrasing your instruction.')

    const parsed = JSON.parse(match[0])
    const transformedRows = parsed.rows
    if (!Array.isArray(transformedRows)) throw new Error('AI returned invalid row data.')

    const finalRows = hasMore ? [...transformedRows, ...rows.slice(MAX_ROWS)] : transformedRows
    const newColumnTypes = detectTypes(headers, transformedRows)

    res.json({
      headers,
      rows: finalRows,
      columnTypes: { ...columnTypes, ...newColumnTypes },
      aiUsed: true,
      description: parsed.description || instruction,
      notice: hasMore ? `Transformation applied to first ${MAX_ROWS} of ${rows.length} rows.` : null,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
