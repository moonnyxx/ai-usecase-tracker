import { STATUS_STYLES } from '../lib/constants'

// A small colored pill showing the status of a use case.
export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] ?? 'bg-line'
      }`}
    >
      {status}
    </span>
  )
}
