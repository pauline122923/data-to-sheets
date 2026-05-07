import { parseFile, parseText } from '../_shared/parser.js'
import { detectTypes } from '../_shared/typeDetector.js'
import { cleanData } from '../_shared/cleaner.js'
import { aiEnhanceTypes } from '../_shared/aiDetector.js'

export async function onRequestPost({ request, env }) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    const text = formData.get('text')

    let rawData
    const apiKey = env.ANTHROPIC_API_KEY

    if (file && file.size > 0) {
      rawData = await parseFile(file, apiKey)
    } else if (text) {
      rawData = await parseText(String(text))
    } else {
      return Response.json({ error: 'No data provided' }, { status: 400 })
    }

    if (!rawData.rows.length) return Response.json({ error: 'No rows found in data' }, { status: 400 })

    const isImage = !!(file && file.type.startsWith('image/'))
    const ruleTypes = detectTypes(rawData.headers, rawData.rows)
    const { types: columnTypes, aiUsed } = await aiEnhanceTypes(rawData.headers, rawData.rows, ruleTypes, apiKey)
    const cleaned = cleanData(rawData.rows, columnTypes)

    return Response.json({
      headers: rawData.headers,
      rows: cleaned,
      columnTypes,
      aiUsed: aiUsed || isImage,
      imageExtracted: isImage,
    })
  } catch (err) {
    return Response.json({ error: err.message }, { status: 400 })
  }
}
