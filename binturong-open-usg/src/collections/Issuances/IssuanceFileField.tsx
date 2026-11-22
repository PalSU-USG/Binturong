'use client'

import React, { useEffect, useId, useState } from 'react'
import type { RelationshipFieldClientComponent } from 'payload'
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  useConfig,
  useField,
  useFormFields,
} from '@payloadcms/ui'
import { useOfficialUpload } from '@/components/DocumentUpload/useOfficialUpload'
import './IssuanceFileField.scss'

type DocSummary = {
  id: number
  title: string
  state: 'pending' | 'ready' | 'failed'
  originalFilename?: string | null
  organization: number | { id: number }
}

const idOf = (value: unknown): number | null => {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number')
    return value.id
  return null
}

/**
 * The signed PDF, uploaded inside the issuance form. It needs "Issued by" first, because the
 * file belongs to that organization; the server checks the PDF before it can be attached.
 */
const IssuanceFileField: RelationshipFieldClientComponent = ({ field, path, readOnly }) => {
  const { config } = useConfig()
  const apiRoute = config.routes.api
  const { value, setValue, showError, errorMessage } = useField<number | null>({ path })
  const organizationID = idOf(useFormFields(([fields]) => fields.organization?.value))
  const issuanceTitle = useFormFields(([fields]) => fields.title?.value)
  const upload = useOfficialUpload(apiRoute)
  const attachedID = idOf(value)
  // Results are kept with the ID they were fetched for, so a stale one is never shown.
  const [attachedResult, setAttached] = useState<{ id: number; doc: DocSummary | null }>()
  const [readyResult, setReadyDocs] = useState<{ org: number; docs: DocSummary[] }>()
  const attached = attachedResult?.id === attachedID ? attachedResult.doc : null
  const readyDocs = readyResult?.org === organizationID ? readyResult.docs : []
  const [replacing, setReplacing] = useState(false)
  const fileInputID = useId()
  const pickID = useId()

  // Show what is attached (also when editing an issuance saved earlier).
  useEffect(() => {
    if (!attachedID) return
    let active = true
    void fetch(`${apiRoute}/documents/${attachedID}?depth=0`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((doc: DocSummary | null) => active && setAttached({ id: attachedID, doc }))
      .catch(() => active && setAttached({ id: attachedID, doc: null }))
    return () => {
      active = false
    }
  }, [apiRoute, attachedID])

  // Files already uploaded for this organization, for issuances whose PDF was uploaded earlier.
  // Refetched when the attached file changes, so a file uploaded here can be picked again.
  useEffect(() => {
    if (!organizationID) return
    let active = true
    void fetch(
      `${apiRoute}/documents?depth=0&limit=100&sort=-updatedAt&where[state][equals]=ready&where[organization][equals]=${organizationID}`,
      { credentials: 'include' },
    )
      .then((res) => (res.ok ? res.json() : { docs: [] }))
      .then(
        (data: { docs?: DocSummary[] }) =>
          active && setReadyDocs({ org: organizationID, docs: data.docs ?? [] }),
      )
      .catch(() => active && setReadyDocs({ org: organizationID, docs: [] }))
    return () => {
      active = false
    }
  }, [apiRoute, organizationID, attachedID])

  async function send() {
    if (!organizationID) return
    const title =
      (typeof issuanceTitle === 'string' && issuanceTitle.trim()) ||
      upload.file?.name.replace(/\.pdf$/i, '') ||
      ''
    const doc = await upload.start({
      title,
      organizationID: String(organizationID),
      previousVersionID: replacing && attachedID ? String(attachedID) : undefined,
    })
    if (doc) {
      setValue(doc.id)
      setReplacing(false)
    }
  }

  const label = typeof field.label === 'string' ? field.label : 'Signed PDF'
  const showPicker = !readOnly && (!attachedID || replacing)

  return (
    <div className={`field-type issuance-file${showError ? ' error' : ''}`}>
      <FieldLabel htmlFor={fileInputID} label={label} required={field.required} />
      <FieldError path={path} showError={showError} message={errorMessage} />

      {!organizationID && !attachedID ? (
        <p className="issuance-file__blocked" role="status">
          First, fill in “Issued by” above. The file belongs to that organization.
        </p>
      ) : null}

      {attachedID && !replacing ? (
        <div className="issuance-file__card issuance-file__card--ready">
          <div className="issuance-file__name">
            <strong>
              {attached?.originalFilename || attached?.title || `File #${attachedID}`}
            </strong>
            <span role="status">
              {attached?.state === 'ready'
                ? 'Checked and attached'
                : attached?.state === 'failed'
                  ? 'This file failed its check. Replace it.'
                  : 'Checking…'}
            </span>
          </div>
          <div className="issuance-file__actions">
            <a href={`${apiRoute}/documents/${attachedID}/file`} target="_blank" rel="noopener">
              Open PDF<span className="issuance-file__hidden"> (opens in a new tab)</span>
            </a>
            {!readOnly && (
              <>
                <button type="button" onClick={() => setReplacing(true)}>
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValue(null)
                    upload.setFile(null)
                  }}
                >
                  Remove
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}

      {showPicker && organizationID ? (
        <div className="issuance-file__card">
          <input
            id={fileInputID}
            type="file"
            accept="application/pdf,.pdf"
            disabled={upload.busy}
            onChange={(event) => upload.setFile(event.target.files?.[0] ?? null)}
          />
          {upload.status === 'uploading' && (
            <p role="status">Uploading… {upload.percent}%. Keep this page open.</p>
          )}
          {upload.status === 'initializing' && <p role="status">Starting the upload…</p>}
          {upload.status === 'verifying' && (
            <p role="status">Checking the file. You can keep filling in the form.</p>
          )}
          {upload.status === 'paused' && <p role="status">Upload paused at {upload.percent}%.</p>}
          {upload.status === 'failed' && (
            <p role="alert">
              This file could not be used. Export it again as PDF and choose it here.
            </p>
          )}
          {upload.error && upload.status !== 'failed' && <p role="alert">{upload.error}</p>}
          <div className="issuance-file__actions">
            {upload.status === 'uploading' ? (
              <button type="button" onClick={() => void upload.pause()}>
                Pause
              </button>
            ) : (
              <button
                type="button"
                disabled={!upload.file || upload.busy}
                onClick={() => void send()}
              >
                {upload.status === 'paused'
                  ? 'Resume upload'
                  : replacing
                    ? 'Upload replacement'
                    : 'Upload PDF'}
              </button>
            )}
            {replacing && !upload.busy && (
              <button type="button" onClick={() => setReplacing(false)}>
                Keep the current file
              </button>
            )}
          </div>
          {!replacing && readyDocs.length > 0 && (
            <div className="issuance-file__existing">
              <label htmlFor={pickID}>Or use a file already uploaded</label>
              <select
                id={pickID}
                value=""
                disabled={upload.busy}
                onChange={(event) => event.target.value && setValue(Number(event.target.value))}
              >
                <option value="">Choose a file</option>
                {readyDocs.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      ) : null}

      <FieldDescription path={path} description={field.admin?.description} />
    </div>
  )
}

export default IssuanceFileField
