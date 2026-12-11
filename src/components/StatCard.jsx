// One card on the Dashboard.
// Either a big number:   <StatCard title="..." value={42} unit="h/week" />
// Or a list of rows:     <StatCard title="..." rows={[{ label, value, badgeClass? }]} />
// Rows get a soft bar showing their size compared with the biggest row.
export default function StatCard({ title, hint, value, unit, rows, tone = 'bg-lavender' }) {
  const max = rows ? Math.max(0, ...rows.map((r) => r.value)) : 0

  return (
    <section className="rounded-2xl border border-line bg-surface p-6">
      <h2 className="text-sm font-medium text-muted">{title}</h2>

      {rows ? (
        <ul className="mt-4 space-y-3">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span>{row.label}</span>
                <span className="font-semibold tabular-nums">
                  {row.value}
                  {unit && <span className="ml-1 font-normal text-muted">{unit}</span>}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-canvas">
                <div
                  className={`h-1.5 rounded-full ${row.badgeClass ?? tone}`}
                  style={{ width: max > 0 ? `${(row.value / max) * 100}%` : '0%' }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-4xl font-semibold tabular-nums">
          {value}
          {unit && <span className="ml-2 text-base font-normal text-muted">{unit}</span>}
        </p>
      )}

      {hint && <p className="mt-4 text-xs text-muted">{hint}</p>}
    </section>
  )
}
