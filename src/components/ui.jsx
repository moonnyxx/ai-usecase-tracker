// Small building blocks shared by all forms, so they look the same everywhere.

export const inputClass =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 outline-none ' +
  'focus:border-lavender-strong focus:ring-2 focus:ring-lavender transition'

export function Field({ label, htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
    </label>
  )
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-lavender-strong text-white hover:opacity-90',
    secondary: 'border border-line bg-surface hover:bg-canvas',
  }
  return (
    <button
      className={`rounded-lg px-4 py-2 font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Alert({ children, tone = 'error' }) {
  const styles = {
    error: 'bg-rose text-ink',
    success: 'bg-mint text-ink',
    info: 'bg-butter text-ink',
  }
  return <div className={`rounded-lg px-3 py-2 text-sm ${styles[tone]}`}>{children}</div>
}

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface p-8 ${className}`}>{children}</div>
  )
}
