import { useEffect, useState } from 'react'
import { getScreenshotUrl } from '../lib/screenshots'

// Shows a private screenshot as a small picture. Click it to open the full size.
// If the database says "you may not see it", it shows a short note instead.
export default function Screenshot({ path, className = 'h-24' }) {
  // remembers which path the link belongs to, so a changed path shows "Loading" again
  const [result, setResult] = useState({ path: null, url: null })

  useEffect(() => {
    let cancelled = false
    getScreenshotUrl(path).then((url) => {
      if (!cancelled) setResult({ path, url })
    })
    return () => {
      cancelled = true
    }
  }, [path])

  if (result.path !== path) {
    return <p className="text-xs text-muted">Loading screenshot…</p>
  }
  if (!result.url) {
    return <p className="text-xs text-muted">Screenshot not available.</p>
  }

  return (
    <a href={result.url} target="_blank" rel="noreferrer" title="Open full size">
      <img
        src={result.url}
        alt="Screenshot of the use case"
        className={`${className} w-auto rounded-lg border border-line object-cover transition hover:opacity-90`}
      />
    </a>
  )
}
