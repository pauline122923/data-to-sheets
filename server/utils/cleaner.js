const STATE_ABBR = {
  'AL':'Alabama','AK':'Alaska','AZ':'Arizona','AR':'Arkansas','CA':'California',
  'CO':'Colorado','CT':'Connecticut','DE':'Delaware','FL':'Florida','GA':'Georgia',
  'HI':'Hawaii','ID':'Idaho','IL':'Illinois','IN':'Indiana','IA':'Iowa',
  'KS':'Kansas','KY':'Kentucky','LA':'Louisiana','ME':'Maine','MD':'Maryland',
  'MA':'Massachusetts','MI':'Michigan','MN':'Minnesota','MS':'Mississippi',
  'MO':'Missouri','MT':'Montana','NE':'Nebraska','NV':'Nevada','NH':'New Hampshire',
  'NJ':'New Jersey','NM':'New Mexico','NY':'New York','NC':'North Carolina',
  'ND':'North Dakota','OH':'Ohio','OK':'Oklahoma','OR':'Oregon','PA':'Pennsylvania',
  'RI':'Rhode Island','SC':'South Carolina','SD':'South Dakota','TN':'Tennessee',
  'TX':'Texas','UT':'Utah','VT':'Vermont','VA':'Virginia','WA':'Washington',
  'WV':'West Virginia','WI':'Wisconsin','WY':'Wyoming','DC':'District of Columbia',
}
const STATE_NAME_TO_ABBR = Object.fromEntries(
  Object.entries(STATE_ABBR).map(([abbr, name]) => [name.toLowerCase(), abbr])
)

function normalizePhone(v) {
  const digits = String(v).replace(/\D/g, '')
  if (digits.length === 11 && digits[0] === '1') {
    return `(${digits.slice(1,4)}) ${digits.slice(4,7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`
  }
  return String(v)
}

function normalizeState(v) {
  const s = String(v).trim()
  const upper = s.toUpperCase()
  if (STATE_ABBR[upper]) return upper                         // already an abbreviation
  const abbr = STATE_NAME_TO_ABBR[s.toLowerCase()]
  if (abbr) return abbr                                       // full name → abbreviation
  return s.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
}

function normalizeName(v) {
  return String(v).trim()
    .toLowerCase()
    .replace(/\b([a-z])/g, c => c.toUpperCase())
}

function cleanData(rows, columnTypes) {
  return rows.map(row => {
    const cleaned = {}
    Object.entries(row).forEach(([key, value]) => {
      let v = typeof value === 'string' ? value.trim() : value
      const type = columnTypes[key]

      if (v === '' || v === null || v === undefined) { cleaned[key] = null; return }

      if (type === 'integer' || type === 'float') {
        const num = parseFloat(String(v).replace(/[,\s]/g, ''))
        if (!isNaN(num)) v = num
      } else if (type === 'currency') {
        const num = parseFloat(String(v).replace(/[$€£¥,\s]/g, ''))
        if (!isNaN(num)) v = num
      } else if (type === 'percent') {
        const s = String(v)
        const num = parseFloat(s.replace('%', '').trim())
        if (!isNaN(num)) v = s.includes('%') ? num / 100 : num
      } else if (type === 'date') {
        const d = new Date(String(v))
        if (!isNaN(d)) v = d.toISOString().split('T')[0]
      } else if (type === 'phone') {
        v = normalizePhone(v)
      } else if (type === 'state') {
        v = normalizeState(v)
      } else if (type === 'name') {
        v = normalizeName(v)
      }

      cleaned[key] = v
    })
    return cleaned
  })
}

module.exports = { cleanData }
