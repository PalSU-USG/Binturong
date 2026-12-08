import React from 'react'

import { formatLongDate } from './format'

/** A <time> element, or null when the date is missing or unreadable so the row is omitted. */
export const dateNode = (value: string | null | undefined) =>
  formatLongDate(value) ? <DateValue value={value} /> : null

export function DateValue({ value }: { value: string | null | undefined }) {
  const text = formatLongDate(value)
  return text ? <time dateTime={String(value)}>{text}</time> : null
}

type Item = { label: string; value: React.ReactNode }

/** Unset values are omitted rather than shown as "N/A" or zero. */
export function RecordMetadata({ items }: { items: Item[] }) {
  const shown = items.filter(
    (item) => item.value !== null && item.value !== undefined && item.value !== false,
  )
  if (!shown.length) return null
  return (
    <dl className="m-0 border-t border-border">
      {shown.map((item) => (
        <div
          key={item.label}
          className="grid grid-cols-1 gap-x-6 gap-y-0.5 border-b border-border py-2.5 sm:grid-cols-[minmax(8rem,12.5rem)_minmax(0,1fr)]"
        >
          <dt className="font-semibold text-foreground">{item.label}</dt>
          <dd className="m-0 text-foreground [overflow-wrap:anywhere]">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
