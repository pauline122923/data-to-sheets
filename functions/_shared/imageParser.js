import Anthropic from '@anthropic-ai/sdk'
import { parse } from 'csv-parse/sync'

const MEDIA_TYPES = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp' }

const PROMPT = `This image contains data — it could be a spreadsheet, table, report, chart, receipt, or form.

Extract ALL data and return it as clean CSV.

Rules:
1. Identify column headers from the first row, bold text, or context
2. Extract every data row visible
3. Preserve numbers exactly as shown
4. Leave empty cells blank (consecutive commas)
5. If multiple tables, extract the primary/largest one

Return ONLY raw CSV — no explanation, no markdown, no code fences.`

function bytesToBase64(bytes) {
  let binary = ''
  const chunkSize = 8192
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

export async function parseImage(file, bytes, apiKey) {
  if (!apiKey) throw new Error('Image extraction requires ANTHROPIC_API_KEY to be set.')

  const ext = file.name.split('.').pop().toLowerCase()
  const mediaType = MEDIA_TYPES[ext] || file.type || 'image/jpeg'
  const base64 = bytesToBase64(bytes)

  const client = new Anthropic({ apiKey })
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 8096,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
        { type: 'text', text: PROMPT },
      ],
    }],
  })

  const raw = response.content[0].text.trim()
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
