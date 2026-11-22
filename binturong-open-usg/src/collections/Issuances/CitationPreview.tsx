'use client'

import React, { useEffect, useState } from 'react'
import { useConfig, useFormFields } from '@payloadcms/ui'
import { citation } from '@/records/citation'
import { issuanceTypes } from '@/records/recordFilters'

const idOf = (value: unknown): number | null => {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number')
    return value.id
  return null
}

/** Shows how the public site will cite this issuance, as the editor types. */
export default function CitationPreview() {
  const { config } = useConfig()
  const type = useFormFields(([fields]) => fields.type?.value)
  const documentNumber = useFormFields(([fields]) => fields.documentNumber?.value)
  const yearID = idOf(useFormFields(([fields]) => fields.academicYear?.value))
  const [year, setYear] = useState<{ id: number; label: string | null }>()
  const yearLabel = year?.id === yearID ? year.label : null

  useEffect(() => {
    if (!yearID) return
    let active = true
    void fetch(`${config.routes.api}/academic-years/${yearID}?depth=0&draft=true`, {
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (found: { label?: string } | null) =>
          active && setYear({ id: yearID, label: found?.label ?? null }),
      )
      .catch(() => active && setYear({ id: yearID, label: null }))
    return () => {
      active = false
    }
  }, [config.routes.api, yearID])

  const cited = citation({
    typeLabel: issuanceTypes.find((t) => t.value === type)?.label ?? 'Issuance',
    documentNumber: typeof documentNumber === 'string' ? documentNumber : null,
    seriesLabel: yearLabel,
  })

  return (
    <p className="citation-preview" role="status" style={{ margin: '0 0 1.5rem' }}>
      {cited ? (
        <>
          Cited as <strong>{cited}</strong>
        </>
      ) : (
        'The citation appears here once the kind, number and academic year are filled in.'
      )}
    </p>
  )
}
