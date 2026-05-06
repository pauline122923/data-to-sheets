import { useState, useMemo } from 'react'
import {
  BarChart, Bar,
  LineChart, Line,
  ScatterChart, Scatter,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'

const CHART_TYPES = ['Bar', 'Line', 'Scatter', 'Pie']
const COLORS = ['#4472C4', '#ED7D31', '#A9C23F', '#FFC000', '#5B9BD5', '#70AD47', '#FF6B6B', '#845EC2']
const NUMERIC = new Set(['integer', 'float', 'currency', 'percent'])

export default function ChartPanel({ data }) {
  const { headers, rows, columnTypes } = data
  const [open, setOpen] = useState(true)
  const [chartType, setChartType] = useState('Bar')
  const [xAxis, setXAxis] = useState(headers[0] || '')
  const [yAxis, setYAxis] = useState('')
  const [valueAxis, setValueAxis] = useState('')

  const numericCols = headers.filter(h => NUMERIC.has(columnTypes[h]))
  const allCols = headers

  const chartData = useMemo(() => rows.slice(0, 500), [rows])

  const activeY = yAxis || numericCols[0] || ''

  const pieData = useMemo(() => {
    if (chartType !== 'Pie' || !xAxis) return []
    const agg = {}
    rows.forEach(row => {
      const key = String(row[xAxis] ?? 'Other')
      const val = valueAxis ? (parseFloat(row[valueAxis]) || 0) : 1
      agg[key] = (agg[key] || 0) + val
    })
    return Object.entries(agg)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, value]) => ({ name, value: +value.toFixed(4) }))
  }, [chartType, xAxis, valueAxis, rows])

  const scatterData = useMemo(() => {
    if (chartType !== 'Scatter') return []
    return chartData.map(row => ({
      x: parseFloat(row[xAxis]) || 0,
      y: parseFloat(row[activeY]) || 0,
    }))
  }, [chartType, xAxis, activeY, chartData])

  function renderChart() {
    if (chartType !== 'Pie' && !activeY) {
      return <Empty text="No numeric columns — charts require at least one numeric column" />
    }
    if (!xAxis) return <Empty text="Select an X axis column to preview a chart" />

    if (chartType === 'Bar') return (
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 50, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey={xAxis} tick={{ fontSize: 11, fill: '#64748b' }} angle={-30} textAnchor="end" interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Bar dataKey={activeY} fill={COLORS[0]} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    )

    if (chartType === 'Line') return (
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 50, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey={xAxis} tick={{ fontSize: 11, fill: '#64748b' }} angle={-30} textAnchor="end" interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey={activeY} stroke={COLORS[0]} dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    )

    if (chartType === 'Scatter') return (
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis type="number" dataKey="x" name={xAxis} tick={{ fontSize: 11, fill: '#64748b' }} label={{ value: xAxis, position: 'insideBottom', offset: -10, fontSize: 11 }} />
          <YAxis type="number" dataKey="y" name={activeY} tick={{ fontSize: 11, fill: '#64748b' }} />
          <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ fontSize: 12 }} formatter={(v, name) => [v, name === 'x' ? xAxis : activeY]} />
          <Scatter data={scatterData} fill={COLORS[0]} opacity={0.6} />
        </ScatterChart>
      </ResponsiveContainer>
    )

    if (chartType === 'Pie') return (
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={pieData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={110}
            innerRadius={40}
          >
            {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip contentStyle={{ fontSize: 12 }} formatter={(v) => [v.toLocaleString()]} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-slate-50 transition-colors"
      >
        <h2 className="font-semibold text-slate-900">Chart Builder</h2>
        <span className="text-slate-400 text-xs font-medium">{open ? '▲ Collapse' : '▼ Expand'}</span>
      </button>

      {open && (
        <div className="border-t border-slate-200 p-6">
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Chart Type</label>
              <div className="flex gap-1">
                {CHART_TYPES.map(type => (
                  <button
                    key={type}
                    onClick={() => setChartType(type)}
                    className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${
                      chartType === type
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {chartType === 'Pie' ? 'Category Column' : 'X Axis'}
              </label>
              <select
                value={xAxis}
                onChange={e => setXAxis(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Select column…</option>
                {(chartType === 'Scatter' ? numericCols : allCols).map(h => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>

            {chartType === 'Pie' ? (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Value (optional)</label>
                <select
                  value={valueAxis}
                  onChange={e => setValueAxis(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">Count rows</option>
                  {numericCols.map(h => <option key={h} value={h}>{h} (sum)</option>)}
                </select>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Y Axis</label>
                <select
                  value={activeY}
                  onChange={e => setYAxis(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {numericCols.length === 0 && <option value="">No numeric columns</option>}
                  {numericCols.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            )}
          </div>

          {renderChart()}
          {chartData.length < rows.length && (
            <p className="text-xs text-slate-400 text-center mt-2">
              Chart shows first {chartData.length.toLocaleString()} of {rows.length.toLocaleString()} rows
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function Empty({ text }) {
  return (
    <div className="h-64 flex items-center justify-center text-slate-400 text-sm">{text}</div>
  )
}
