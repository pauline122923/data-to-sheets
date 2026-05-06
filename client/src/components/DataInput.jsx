import { useState, useRef, useEffect } from 'react'

const TABS = [
  { id: 'upload', label: 'Upload File' },
  { id: 'paste',  label: 'Paste / Type' },
  { id: 'image',  label: '✦ Screenshot' },
]

export default function DataInput({ onLoad, loading }) {
  const [tab, setTab] = useState('upload')
  const [text, setText] = useState('')
  const [fileDragOver, setFileDragOver] = useState(false)
  const [imgDragOver, setImgDragOver] = useState(false)
  const [imagePreview, setImagePreview] = useState(null)
  const [imageName, setImageName] = useState('')
  const fileRef  = useRef(null)
  const imageRef = useRef(null)

  // Clean up object URL on unmount or when preview changes
  useEffect(() => {
    return () => { if (imagePreview) URL.revokeObjectURL(imagePreview) }
  }, [imagePreview])

  function submitFile(file) {
    const fd = new FormData()
    fd.append('file', file)
    onLoad(fd)
  }

  function submitText(value) {
    if (!value.trim()) return
    const fd = new FormData()
    fd.append('text', value)
    onLoad(fd)
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImagePreview(URL.createObjectURL(file))
    setImageName(file.name)
    submitFile(file)
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImagePreview(null)
    setImageName('')
    if (imageRef.current) imageRef.current.value = ''
  }

  function onFileDrop(e) {
    e.preventDefault()
    setFileDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) submitFile(file)
  }

  function onImageDrop(e) {
    e.preventDefault()
    setImgDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleImageFile(file)
  }

  function onPaste(e) {
    // Handle pasted images (from clipboard screenshot)
    const items = Array.from(e.clipboardData.items)
    const imageItem = items.find(item => item.type.startsWith('image/'))
    if (imageItem) {
      e.preventDefault()
      const file = imageItem.getAsFile()
      if (file) {
        setTab('image')
        handleImageFile(file)
      }
      return
    }
    // Handle pasted text
    e.preventDefault()
    const pasted = e.clipboardData.getData('text')
    if (pasted.trim()) {
      setText(pasted)
      submitText(pasted)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-slate-200">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-5 py-3 text-sm font-medium transition-colors ${
              tab === id
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/40'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="p-6">
        {/* ── Upload File tab ── */}
        {tab === 'upload' && (
          <div
            className={`border-2 border-dashed rounded-xl p-14 text-center cursor-pointer transition-colors select-none ${
              fileDragOver
                ? 'border-blue-400 bg-blue-50'
                : 'border-slate-300 hover:border-blue-300 hover:bg-slate-50/80'
            }`}
            onDragOver={e => { e.preventDefault(); setFileDragOver(true) }}
            onDragLeave={() => setFileDragOver(false)}
            onDrop={onFileDrop}
            onClick={() => fileRef.current.click()}
          >
            <div className="text-5xl mb-3 pointer-events-none">📊</div>
            <p className="text-slate-700 font-medium pointer-events-none">
              {loading ? 'Processing…' : 'Drop file here, or click to browse'}
            </p>
            <p className="text-slate-400 text-sm mt-1 pointer-events-none">
              CSV · TSV · JSON · Excel (.xlsx / .xls)
            </p>
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept=".csv,.tsv,.json,.xlsx,.xls"
              onChange={e => e.target.files[0] && submitFile(e.target.files[0])}
              disabled={loading}
            />
          </div>
        )}

        {/* ── Paste / Type tab ── */}
        {tab === 'paste' && (
          <div className="space-y-3">
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              onPaste={onPaste}
              placeholder="Paste or type CSV, TSV, or JSON here…"
              className="w-full h-56 font-mono text-sm border border-slate-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none placeholder:text-slate-300"
              disabled={loading}
            />
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Tip: pasting from Excel auto-submits · you can also paste a screenshot here
              </p>
              <button
                onClick={() => submitText(text)}
                disabled={!text.trim() || loading}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Load Data
              </button>
            </div>
          </div>
        )}

        {/* ── Screenshot / Image tab ── */}
        {tab === 'image' && (
          <div className="space-y-4">
            {/* Drop zone (hidden when preview is showing) */}
            {!imagePreview && (
              <div
                className={`border-2 border-dashed rounded-xl p-14 text-center cursor-pointer transition-colors select-none ${
                  imgDragOver
                    ? 'border-violet-400 bg-violet-50'
                    : 'border-slate-300 hover:border-violet-300 hover:bg-slate-50/80'
                }`}
                onDragOver={e => { e.preventDefault(); setImgDragOver(true) }}
                onDragLeave={() => setImgDragOver(false)}
                onDrop={onImageDrop}
                onClick={() => imageRef.current.click()}
              >
                <div className="text-5xl mb-3 pointer-events-none">🖼️</div>
                <p className="text-slate-700 font-medium pointer-events-none">
                  Drop a screenshot here, or click to browse
                </p>
                <p className="text-slate-400 text-sm mt-1 pointer-events-none">
                  PNG · JPG · WebP · GIF — AI will read and extract all data
                </p>
                <p className="text-slate-400 text-xs mt-3 pointer-events-none">
                  Works with spreadsheet screenshots, reports, tables, receipts, and forms
                </p>
                <input
                  ref={imageRef}
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={e => e.target.files[0] && handleImageFile(e.target.files[0])}
                  disabled={loading}
                />
              </div>
            )}

            {/* Image preview + status */}
            {imagePreview && (
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-slate-400 text-sm">🖼️</span>
                    <span className="text-sm text-slate-600 truncate">{imageName || 'Screenshot'}</span>
                  </div>
                  {!loading && (
                    <button
                      onClick={clearImage}
                      className="text-xs text-slate-400 hover:text-red-500 transition-colors flex-shrink-0 ml-2"
                    >
                      ✕ Clear
                    </button>
                  )}
                </div>
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Data screenshot"
                    className={`w-full max-h-72 object-contain bg-slate-50 ${loading ? 'opacity-50' : ''}`}
                  />
                  {loading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/70">
                      <div className="w-8 h-8 border-3 border-violet-500 border-t-transparent rounded-full animate-spin" style={{ borderWidth: 3 }} />
                      <div className="text-center">
                        <p className="text-sm font-semibold text-violet-700">AI is reading your image…</p>
                        <p className="text-xs text-slate-400 mt-1">Detecting columns, rows, and data types</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Paste shortcut hint */}
            {!imagePreview && (
              <p className="text-xs text-slate-400 text-center">
                You can also take a screenshot and paste it directly into the Paste tab (Cmd+V)
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
