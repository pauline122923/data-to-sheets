import Anthropic from '@anthropic-ai/sdk'
import { detectTypes } from '../_shared/typeDetector.js'

export async function onRequestPost({ request, env }) {
  try {
    const { headers, rows, columnTypes, instruction } = await request.json()
    if (!instruction?.trim()) return Response.json({ error: 'No instruction provided' }, { status: 400 })

    const apiKey = env.ANTHROPIC_API_KEY
    if (!apiKey) return Response.json({ error: 'ANTHROPIC_API_KEY is required for AI instructions.' }, { status: 400 })

    const MAX_ROWS = 500
    const rowsToSend = rows.slice(0, MAX_ROWS)
    const hasMore = rows.length > MAX_ROWS

    const client = new Anthropic({ apiKey })
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 8096,
      system: 'You are a data transformation assistant. Return valid JSON only — no markdown, no explanation.',
      messages: [{
        role: 'user',
        content: `Transform this dataset according to the instruction below.

Instruction: "${instruction}"

Dataset (${rowsToSend.length} rows):
${JSON.stringify(rowsToSend)}

Return a JSON object with exactly two keys:
{
  "description": "one sentence describing what you changed",
  "rows": [ ...full transformed array of row objects with same keys as input... ]
}`,
      }],
    })

    const text = response.content[0].text.trim()
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('AI returned an unexpected response — try rephrasing your instruction.')

    const parsed = JSON.parse(match[0])
    if (!Array.isArray(parsed.rows)) throw new Error('AI returned invalid row data.')

    const finalRows = hasMore ? [...parsed.rows, ...rows.slice(MAX_ROWS)] : parsed.rows
    const newTypes = detectTypes(headers, parsed.rows)

    return Response.json({
      headers,
      rows: finalRows,
      columnTypes: { ...columnTypes, ...newTypes },
      aiUsed: true,
      description: parsed.description || instruction,
      notice: hasMore ? `Transformation applied to first ${MAX_ROWS} of ${rows.length} rows.` : null,
    })
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 })
  }
}
