const US_STATE_ABBRS = new Set([
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN',
  'IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV',
  'NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN',
  'TX','UT','VT','VA','WA','WV','WI','WY','DC',
])
const US_STATE_NAMES = new Set([
  'alabama','alaska','arizona','arkansas','california','colorado','connecticut',
  'delaware','florida','georgia','hawaii','idaho','illinois','indiana','iowa',
  'kansas','kentucky','louisiana','maine','maryland','massachusetts','michigan',
  'minnesota','mississippi','missouri','montana','nebraska','nevada',
  'new hampshire','new jersey','new mexico','new york','north carolina',
  'north dakota','ohio','oklahoma','oregon','pennsylvania','rhode island',
  'south carolina','south dakota','tennessee','texas','utah','vermont',
  'virginia','washington','west virginia','wisconsin','wyoming','district of columbia',
])

function looksLikePhone(v) {
  const digits = String(v).replace(/\D/g, '')
  return digits.length === 10 || (digits.length === 11 && digits[0] === '1')
}

function looksLikeState(v) {
  const s = String(v).trim()
  return US_STATE_ABBRS.has(s.toUpperCase()) || US_STATE_NAMES.has(s.toLowerCase())
}

function detectTypes(headers, rows) {
  const types = {}
  headers.forEach(h => {
    const lower = h.toLowerCase()
    const values = rows.map(r => r[h]).filter(v => v !== '' && v !== null && v !== undefined)

    // Column name hints take priority
    if (/phone|tel|fax|mobile|cell/.test(lower)) { types[h] = 'phone'; return }
    if (/\bstate\b|\bprovince\b/.test(lower))     { types[h] = 'state'; return }
    if (/\bname\b/.test(lower))                    { types[h] = 'name';  return }

    types[h] = inferType(values)

    // Value-based overrides for ambiguous cases
    if (values.length > 0) {
      const sample = values.slice(0, 50)
      if (types[h] === 'integer' && sample.every(looksLikePhone)) { types[h] = 'phone'; return }
      if ((types[h] === 'string' || types[h] === 'category') && sample.every(looksLikeState)) { types[h] = 'state' }
    }
  })
  return types
}

function inferType(values) {
  if (!values.length) return 'string'
  const sample = values.slice(0, 200)

  const hasPercent = sample.some(v => /^\s*-?\d[\d,.]*\s*%\s*$/.test(String(v)))
  if (hasPercent) return 'percent'

  const hasCurrency = sample.some(v => /^\s*[$€£¥]\s*-?[\d,]+/.test(String(v)))
  if (hasCurrency && sample.every(v => /^\s*[$€£¥\-\d,.\s]+$/.test(String(v)))) return 'currency'

  const allNumeric = sample.every(v => {
    const s = String(v).replace(/[,\s]/g, '')
    return s !== '' && !isNaN(parseFloat(s)) && isFinite(s)
  })
  if (allNumeric) {
    const hasDecimals = sample.some(v => String(v).includes('.'))
    return hasDecimals ? 'float' : 'integer'
  }

  const datePatterns = [
    /^\d{4}-\d{2}-\d{2}(T.*)?$/,
    /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/,
    /^[A-Za-z]+ \d{1,2},? \d{4}$/,
    /^\d{1,2} [A-Za-z]+ \d{4}$/,
  ]
  const allDates = sample.every(v => {
    const s = String(v).trim()
    return datePatterns.some(p => p.test(s)) || (!isNaN(Date.parse(s)) && isNaN(Number(s)))
  })
  if (allDates) return 'date'

  const uniqueRatio = new Set(sample).size / sample.length
  if (uniqueRatio < 0.3 && sample.length > 5) return 'category'

  return 'string'
}

module.exports = { detectTypes }
