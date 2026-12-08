import Link from 'next/link'
import React from 'react'

import { Button } from '@/components/ui/button'
import { ADVANCED_SEARCH_PATH, type AdvancedSearchParams, type SearchOrder, type SearchType } from './params'

/**
 * Native no-JS GET form for `/advanced-search`.
 *
 * - `role="search"`, explicit `<label>`s, `<fieldset>`/`<legend>`, named controls.
 * - Real submit (`method="get"`, `action={ADVANCED_SEARCH_PATH}`); no client JS required.
 * - Only supported filters; no XenForo-only tabs or invented data.
 * - Current URL values are restored; `page` is never rendered, so any filter change resets paging.
 * - Safe rendering: values are React-escaped text, never raw markup.
 * - No raw colors; semantic tokens; 44px targets; visible focus; reduced-motion safe; no em dash.
 */

type ContentTypeOption = { value: SearchType; label: string }

/** `/advanced-search` supports exactly these; no XenForo-only content types. */
const CONTENT_TYPES: readonly ContentTypeOption[] = [
  { value: 'all', label: 'Everything' },
  { value: 'updates', label: 'Updates' },
  { value: 'issuances', label: 'Issuances' },
  { value: 'reports', label: 'Reports' },
]

const ORDER_OPTIONS: readonly { value: SearchOrder; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'date', label: 'Date, newest first' },
]

const labelClass = 'text-sm font-medium leading-none text-foreground'
const fieldClass =
  'min-h-[var(--target-hit)] w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-base text-foreground shadow-xs'
const hintClass = 'm-0 text-[length:var(--text-meta)] text-muted-foreground'
const choiceClass = 'inline-flex min-h-[var(--target-hit)] items-center gap-2 text-sm text-foreground'
const choiceInputClass = 'size-5 shrink-0 accent-primary'

export const AdvancedSearchForm: React.FC<{
  values: AdvancedSearchParams
  dateRangeError?: string
}> = ({ values, dateRangeError }) => {
  const { q, type, titleOnly, postedBy, newerThan, olderThan, order } = values
  const clearHref = q
    ? `${ADVANCED_SEARCH_PATH}?${new URLSearchParams({ q }).toString()}`
    : ADVANCED_SEARCH_PATH

  return (
    <form
      action={ADVANCED_SEARCH_PATH}
      method="get"
      role="search"
      aria-label="Advanced search"
      className="flex flex-col gap-5 rounded-md border border-border border-t-[3px] border-t-brand bg-card p-5"
    >
      <h2 className="m-0 font-heading text-lg font-semibold text-foreground">Search filters</h2>
      <div className="flex flex-col gap-2">
        <label className={labelClass} htmlFor="advanced-search-q">
          Keywords
        </label>
        <input
          id="advanced-search-q"
          name="q"
          type="search"
          defaultValue={q ?? ''}
          maxLength={100}
          autoComplete="off"
          className={fieldClass}
          placeholder="Search by title or document number"
        />
        <p className={hintClass}>At least two characters.</p>
      </div>

      <div className="flex flex-col gap-2">
        <label className={labelClass} htmlFor="advanced-search-type">
          Search in
        </label>
        <select id="advanced-search-type" name="type" defaultValue={type} className={fieldClass}>
          {CONTENT_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="flex flex-col gap-4 rounded-md border border-border p-4">
        <legend className={labelClass}>Filters</legend>

        <label className={choiceClass} htmlFor="advanced-search-title-only">
          <input
            id="advanced-search-title-only"
            name="titleOnly"
            type="checkbox"
            value="1"
            defaultChecked={titleOnly}
            className={choiceInputClass}
          />
          Search titles only
        </label>

        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="advanced-search-posted-by">
            Posted by
          </label>
          <input
            id="advanced-search-posted-by"
            name="postedBy"
            type="text"
            defaultValue={postedBy.join(', ')}
            autoComplete="off"
            className={fieldClass}
            placeholder="Comma-separated names"
          />
          <p className={hintClass}>Any match; applies to updates only.</p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label className={labelClass} htmlFor="advanced-search-newer-than">
              Newer than
            </label>
            <input
              id="advanced-search-newer-than"
              name="newerThan"
              type="date"
              defaultValue={newerThan ?? ''}
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass} htmlFor="advanced-search-older-than">
              Older than
            </label>
            <input
              id="advanced-search-older-than"
              name="olderThan"
              type="date"
              defaultValue={olderThan ?? ''}
              aria-invalid={dateRangeError ? 'true' : undefined}
              aria-describedby={dateRangeError ? 'advanced-search-date-error' : undefined}
              className={fieldClass}
            />
            {dateRangeError && (
              <p
                id="advanced-search-date-error"
                role="alert"
                className="m-0 border-l-[3px] border-l-brand pl-2.5 text-sm font-medium text-foreground"
              >
                {dateRangeError}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2 rounded-md border border-border p-4">
        <legend className={labelClass}>Order by</legend>
        {ORDER_OPTIONS.map((option) => (
          <label key={option.value} className={choiceClass} htmlFor={`advanced-search-order-${option.value}`}>
            <input
              id={`advanced-search-order-${option.value}`}
              name="order"
              type="radio"
              value={option.value}
              defaultChecked={order === option.value}
              className={choiceInputClass}
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="motion-reduce:transition-none">Apply filters</Button>
        <Button asChild variant="outline" className="motion-reduce:transition-none">
          <Link href={clearHref}>Clear filters</Link>
        </Button>
      </div>
    </form>
  )
}
