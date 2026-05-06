import { useState } from 'react'

const EXAMPLES = [
  'Remove all periods from every cell',
  'Format phone numbers as (XXX) XXX-XXXX',
  'Capitalize names properly (Title Case)',
  'Convert state names to 2-letter abbreviations',
  'Remove dollar signs and commas from salary',
  'Trim extra spaces from all values',
  'Replace all dashes with spaces',
  'Make all emails lowercase',
]

export default function TransformPanel({ data, onTransform }) {
  const [instruction, setInstruction] = useState('')
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])
  const [notice, setNotice] = useState(null)
  const [open, setOpen] = useState(true)

  async function apply(instr) {
    const text = instr.trim()
    if (!text || loading) return
    setLoading(true)
    setNotice(null)

    try {
      const res = await fetch('/api/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, instruction: text }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Transform failed')

      setHistory(h => [{ instruction: text, description: json.description }, ...h].slice(0, 6))
      if (json.notice) setNotice(json.notice)
      onTransform(json)
      setInstruction('')
    } catch (e) {
      setNotice(`Error: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-slate-50 transition-colors"
      >
        <div>
          <h2 className="font-semibold text-slate-900">AI Instructions</h2>
          <p className="text-xs text-slate-400 mt-0.5">Ask Claude to clean or transform your data in plain English</p>
        </div>
        <span className="text-slate-400 text-xs font-medium">{open ? '▲ Collapse' : '▼ Expand'}</span>
      </button>

      {open && (
        <div className="border-t border-slate-200 p-6 space-y-4">
          {/* Input row */}
          <div className="flex gap-2">
            <input
              value={instruction}
              onChange={e => setInstruction(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && apply(instruction)}
              placeholder='e.g. "Remove all periods" · "Format phones as (XXX) XXX-XXXX" · "Make emails lowercase"'
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-50"
              disabled={loading}
            />
            <button
              onClick={() => apply(instruction)}
              disabled={!instruction.trim() || loading}
              className="px-4 py-2 bg-violet-600 text-white text-sm font-semibold rounded-lg hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 flex-shrink-0"
            >
              {loading
                ? <><span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Applying…</>
                : '✦ Apply'}
            </button>
          </div>

          {/* Example chips */}
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-slate-400 shrink-0">Try:</span>
            {EXAMPLES.map(ex => (
              <button
                key={ex}
                onClick={() => apply(ex)}
                disabled={loading}
                className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-violet-50 hover:text-violet-700 text-slate-500 rounded-full transition-colors disabled:opacity-40"
              >
                {ex}
              </button>
            ))}
          </div>

          {/* Notice */}
          {notice && (
            <p className={`text-xs rounded px-3 py-2 border ${
              notice.startsWith('Error')
                ? 'bg-red-50 border-red-200 text-red-600'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}>
              {notice}
            </p>
          )}

          {/* History */}
          {history.length > 0 && (
            <div className="space-y-1 pt-1">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Applied</p>
              {history.map((h, i) => (
                <div key={i} className="flex items-start gap-2 group">
                  <span className="text-emerald-500 mt-0.5 text-xs">✓</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-600 truncate">{h.description || h.instruction}</p>
                  </div>
                  <button
                    onClick={() => apply(h.instruction)}
                    disabled={loading}
                    className="text-xs text-slate-300 hover:text-violet-500 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                    title="Re-apply"
                  >
                    ↩
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
