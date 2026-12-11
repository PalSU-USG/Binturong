import React from 'react'

export type RecordNoticeData = {
  heading: string
  body?: string | null
}

/**
 * Record-level notice (e.g., venue change, cancellation, or supersession).
 * Renders only when a truthful source-backed heading is provided.
 */
export function RecordNotice({
  notice,
  id = 'record-notice-heading',
}: {
  notice?: RecordNoticeData | null
  id?: string
}) {
  if (!notice?.heading?.trim()) return null
  return (
    <aside
      aria-labelledby={id}
      className="mb-6 border-l-4 border-l-brand bg-status-warning-bg px-4 py-3.5 text-status-warning-fg"
    >
      <strong className="block font-heading text-base font-semibold" id={id}>
        {notice.heading}
      </strong>
      {notice.body?.trim() && <p className="mt-1 mb-0 text-sm">{notice.body}</p>}
    </aside>
  )
}
