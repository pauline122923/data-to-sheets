const STYLES = {
  integer:  'bg-blue-100 text-blue-700',
  float:    'bg-blue-100 text-blue-700',
  currency: 'bg-emerald-100 text-emerald-700',
  percent:  'bg-emerald-100 text-emerald-700',
  date:     'bg-purple-100 text-purple-700',
  category: 'bg-orange-100 text-orange-700',
  phone:    'bg-cyan-100 text-cyan-700',
  state:    'bg-indigo-100 text-indigo-700',
  name:     'bg-pink-100 text-pink-700',
  string:   'bg-slate-100 text-slate-600',
}

export default function TypeBadge({ type }) {
  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide ${STYLES[type] || STYLES.string}`}>
      {type}
    </span>
  )
}
