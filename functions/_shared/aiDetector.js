import Anthropic from '@anthropic-ai/sdk'

const VALID_TYPES = new Set(['phone','state','name','email','zipcode','date','currency','percent','integer','float','category','string'])
const SEMANTIC_TYPES = new Set(['phone','state','name','email','zipcode'])

export async function aiEnhanceTypes(headers, rows, existingTypes, apiKey) {
  if (!apiKey) return { types: existingTypes, aiUsed: false }

  const client = new Anthropic({ apiKey })
  const columnInfo = headers.map(h => {
    const samples = [...new Set(
      rows.slice(0, 100).map(r => r[h]).filter(v => v !== null && v !== '' && v !== undefined)
    )].slice(0, 8)
    return `- "${h}": ${JSON.stringify(samples)}`
  }).join('\n')

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 600,
      messages: [{
        role: 'user',
        content: `Classify each column in this dataset. Return ONLY a JSON object — no explanation, no markdown.

Valid types: phone, state, name, email, zipcode, date, currency, percent, integer, float, category, string

Columns and sample values:\n${columnInfo}`,
      }],
    })

    const text = response.content[0].text.trim()
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return { types: existingTypes, aiUsed: false }

    const aiTypes = JSON.parse(match[0])
    const merged = { ...existingTypes }
    Object.entries(aiTypes).forEach(([col, type]) => {
      if (!headers.includes(col) || !VALID_TYPES.has(type)) return
      const ruleType = existingTypes[col]
      if (SEMANTIC_TYPES.has(type) || ruleType === 'string' || ruleType === 'category') merged[col] = type
    })
    return { types: merged, aiUsed: true }
  } catch (e) {
    console.warn('AI type detection skipped:', e.message)
    return { types: existingTypes, aiUsed: false }
  }
}
