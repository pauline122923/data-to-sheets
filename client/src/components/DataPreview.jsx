import TypeBadge from './TypeBadge'

const MAX_PREVIEW = 100

export default function DataPreview({ data, onDownload }) {
  const { headers, rows, columnTypes } = data
  const preview = rows.slice(0, MAX_PREVIEW)

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-slate-900">Data Preview</h2>
            {data.imageExtracted && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-violet-100 text-violet-700 border border-violet-200">
                ✦ Extracted from image
              </span>
            )}
            {data.aiUsed && !data.imageExtracted && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-violet-100 text-violet-700 border border-violet-200">
                ✦ AI Enhanced
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {rows.length.toLocaleString()} rows · {headers.length} columns
            {rows.length > MAX_PREVIEW && ` · showing first ${MAX_PREVIEW}`}
          </p>
        </div>
        <button
          onClick={onDownload}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 transition-colors shadow-sm"
        >
          ↓ Download Excel
        </button>
      </div>

      <div className="overflow-auto max-h-[420px]">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white z-10 border-b border-slate-200">
            <tr>
              {headers.map(h => (
                <th key={h} className="text-left px-4 py-3 font-medium text-slate-700 whitespace-nowrap">
                  <div className="flex flex-col gap-1.5">
                    <span className="truncate max-w-[180px]" title={h}>{h}</span>
                    <TypeBadge type={columnTypes[h]} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                {headers.map(h => (
                  <td
                    key={h}
                    className="px-4 py-2 text-slate-600 whitespace-nowrap max-w-[200px] truncate"
                    title={row[h] !== null ? String(row[h]) : ''}
                  >
                    {row[h] === null || row[h] === undefined || row[h] === ''
                      ? <span className="text-slate-300">—</span>
                      : String(row[h])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
