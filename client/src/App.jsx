import { useState } from 'react'
import DataInput from './components/DataInput'
import DataPreview from './components/DataPreview'
import TransformPanel from './components/TransformPanel'
import ChartPanel from './components/ChartPanel'

export default function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleLoad(formData) {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/parse', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to parse data')
      setData(json)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleDownload() {
    try {
      const res = await fetch('/api/generate-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error('Failed to generate Excel')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'data.xlsx'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">DataToSheets</h1>
            <p className="text-xs text-slate-400 mt-0.5">Upload or paste data — get a formatted Excel spreadsheet</p>
          </div>
          {data && (
            <button
              onClick={() => setData(null)}
              className="text-xs text-slate-400 hover:text-slate-600 underline"
            >
              Load new data
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {!data && <DataInput onLoad={handleLoad} loading={loading} />}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
            <span className="mt-0.5">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-3 py-12 text-blue-600">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-medium">Parsing and cleaning your data…</span>
          </div>
        )}

        {data && (
          <>
            <DataPreview data={data} onDownload={handleDownload} />
            <TransformPanel data={data} onTransform={setData} />
            <ChartPanel data={data} />
          </>
        )}
      </main>
    </div>
  )
}
