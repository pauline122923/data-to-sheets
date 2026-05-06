const Anthropic = require('@anthropic-ai/sdk')
const { parse } = require('csv-parse/sync')

const MEDIA_TYPE_MAP = {
  png:  'image/png',
  jpg:  'image/jpeg',
  jpeg: 'image/jpeg',
  gif:  'image/gif',
  webp: 'image/webp',
}

const EXTRACT_PROMPT = `This image contains data — it could be a spreadsheet, table, report, chart, receipt, form, database export, or any document with structured information.

Your task: extract ALL data you can see and return it as clean CSV.

Rules:
1. Identify column headers from the first row, bold text, or context clues
2. Extract every data row visible, even partial rows at the edges
3. Preserve numbers exactly as shown — do not add or remove decimal places
4. Preserve dates in their original format
5. Leave empty cells blank (consecutive commas)
6. If the image has multiple separate tables, extract the primary/largest one
7. For merged cells, repeat the value in each affected column
8. For multi-line text in a cell, collapse to a single line

Return ONLY raw CSV — no explanation, no markdown, no code fences, no extra text.

Example of correct output:
Name,Department,Salary,Start Date
John Smith,Engineering,95000,2021-03-15
Jane Doe,Marketing,82000,2020-11-01`

async function parseImage(file) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('Image extraction requires ANTHROPIC_API_KEY to be set on the server.')
  }

  const ext = file.originalname.split('.').pop().toLowerCase()
  const mediaType = MEDIA_TYPE_MAP[ext] || file.mimetype || 'image/jpeg'
  const base64 = file.buffer.toString('base64')

  const client = new Anthropic()

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 8096,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: mediaType, data: base64 },
        },
        {
          type: 'text',
          text: EXTRACT_PROMPT,
        },
      ],
    }],
  })

  const raw = response.content[0].text.trim()
  // Strip any accidental markdown fences Claude might add
  const csv = raw.replace(/^```[a-z]*\n?/gm, '').replace(/```\s*$/gm, '').trim()

  const records = parse(csv, { skip_empty_lines: true, trim: true, relax_column_count: true })
  if (!records.length) throw new Error('No data could be extracted from the image.')

  const headers = records[0].map(String)
  const rows = records.slice(1).map(row => {
    const obj = {}
    headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? row[i] : '' })
    return obj
  })

  return { headers, rows }
}

module.exports = { parseImage }
