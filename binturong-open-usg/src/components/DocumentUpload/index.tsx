'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  Button,
  Drawer,
  FieldLabel,
  ReactSelect,
  useAuth,
  useConfig,
  useModal,
} from '@payloadcms/ui'
import { hasRole } from '@/access/roles'
import { useOfficialUpload } from './useOfficialUpload'

type OrgOption = { id: number; name: string }
type DocOption = { id: number; organization: number | { id: number }; state: string; title: string; verifiedAt?: string | null }

const DRAWER_SLUG = 'official-document-upload'

export default function DocumentUpload() {
  const { user } = useAuth()
  const { config } = useConfig()
  const { isModalOpen, openModal, closeModal } = useModal()

  const [organizations, setOrganizations] = useState<OrgOption[]>([])
  const [readyDocs, setReadyDocs] = useState<DocOption[]>([])
  const [title, setTitle] = useState('')
  const [organizationID, setOrganizationID] = useState('')
  const [previousVersionID, setPreviousVersionID] = useState('')
  const errorRef = useRef<HTMLParagraphElement>(null)

  const canUpload = Boolean(user && hasRole(user.role, 'editor'))
  const isOpen = isModalOpen(DRAWER_SLUG)
  const apiRoute = config.routes.api
  const upload = useOfficialUpload(apiRoute)
  const { status, progress, percent, busy, verifiedDoc, error } = upload

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  useEffect(() => {
    if (!isOpen || !canUpload) return
    let active = true
    async function loadOptions() {
      try {
        const [orgsRes, docsRes] = await Promise.all([
          fetch(`${apiRoute}/organizations?limit=200&depth=0&draft=true`, {
            cache: 'no-store',
            credentials: 'include',
          }),
          fetch(`${apiRoute}/documents?where[state][equals]=ready&limit=200&depth=0`, {
            cache: 'no-store',
            credentials: 'include',
          }),
        ])
        if (!active) return
        if (orgsRes.ok) {
          const orgData = (await orgsRes.json()) as { docs?: OrgOption[] }
          setOrganizations(orgData.docs ?? [])
        }
        if (docsRes.ok) {
          const docData = (await docsRes.json()) as { docs?: DocOption[] }
          setReadyDocs(
            (docData.docs ?? []).filter((doc) => doc.state === 'ready' && Boolean(doc.verifiedAt)),
          )
        }
      } catch {
        // Keep form interactive even if background option prefetch fails
      }
    }
    void loadOptions()
    return () => {
      active = false
    }
  }, [apiRoute, canUpload, isOpen])

  if (!canUpload) return null

  const orgOptions = organizations.map((org) => ({
    label: `${org.name} (#${org.id})`,
    value: String(org.id),
  }))

  const filteredPreviousOptions = readyDocs
    .filter((doc) => {
      if (!organizationID) return false
      const docOrg =
        typeof doc.organization === 'object' && doc.organization !== null
          ? doc.organization.id
          : doc.organization
      return String(docOrg) === organizationID
    })
    .map((doc) => ({
      label: `${doc.title} (#${doc.id})`,
      value: String(doc.id),
    }))

  return (
    <div className="document-upload-toolbar">
      <Button
        buttonStyle="secondary"
        onClick={() => {
          upload.setError('')
          openModal(DRAWER_SLUG)
        }}
      >
        Upload official PDF
      </Button>
      <Drawer slug={DRAWER_SLUG} title="Upload official PDF">
        {isOpen && (
          <div className="document-upload" data-testid="document-upload-drawer">
            {error && (
              <p role="alert" ref={errorRef} tabIndex={-1}>
                {error}
              </p>
            )}
            <div className="field-type text">
              <FieldLabel htmlFor="official-doc-title" label="Document title" required />
              <input
                id="official-doc-title"
                type="text"
                value={title}
                disabled={busy}
                onChange={(event) => {
                  setTitle(event.target.value)
                  upload.reset()
                }}
              />
            </div>

            <div className="field-type select">
              <FieldLabel htmlFor="official-doc-organization" label="Organization" required />
              <ReactSelect
                inputId="official-doc-organization"
                disabled={busy}
                options={orgOptions}
                value={orgOptions.find((option) => option.value === organizationID)}
                onChange={(option) => {
                  const nextOrg = option && !Array.isArray(option) ? String(option.value) : ''
                  setOrganizationID(nextOrg)
                  setPreviousVersionID('')
                  upload.reset()
                }}
              />
            </div>

            <div className="field-type select">
              <FieldLabel
                htmlFor="official-doc-previous-version"
                label="Replaces ready document (optional)"
              />
              <ReactSelect
                inputId="official-doc-previous-version"
                disabled={busy || !organizationID}
                isClearable
                options={filteredPreviousOptions}
                value={filteredPreviousOptions.find(
                  (option) => option.value === previousVersionID,
                )}
                onChange={(option) => {
                  const nextPrev = option && !Array.isArray(option) ? String(option.value) : ''
                  setPreviousVersionID(nextPrev)
                  upload.reset()
                }}
              />
            </div>

            <div className="field-type text">
              <FieldLabel htmlFor="official-doc-file" label="Official PDF file" required />
              <input
                id="official-doc-file"
                type="file"
                accept="application/pdf,.pdf"
                disabled={busy}
                onChange={(event) => upload.setFile(event.target.files?.[0] ?? null)}
              />
            </div>

            {status !== 'idle' && (
              <p role="status" data-testid="document-upload-status">
                {status === 'initializing' && 'Allocating upload session…'}
                {status === 'uploading' &&
                  `Uploading PDF: ${percent}% (${progress.loaded.toLocaleString()} / ${progress.total.toLocaleString()} bytes)`}
                {status === 'paused' &&
                  `Upload paused at ${percent}% (${progress.loaded.toLocaleString()} / ${progress.total.toLocaleString()} bytes).`}
                {status === 'verifying' && 'Verifying uploaded PDF on the server…'}
                {status === 'ready' &&
                  verifiedDoc &&
                  `Verified ready document #${verifiedDoc.id} (${verifiedDoc.size.toLocaleString()} bytes, SHA-256: ${verifiedDoc.sha256}).`}
                {status === 'failed' &&
                  'Verification failed. Choose a valid PDF file to start a new upload request.'}
              </p>
            )}

            <div className="document-upload__actions">
              {status !== 'uploading' && status !== 'ready' && (
                <Button
                  disabled={busy}
                  onClick={() => void upload.start({ title, organizationID, previousVersionID })}
                >
                  {status === 'paused' ? 'Resume upload' : 'Upload and verify PDF'}
                </Button>
              )}
              {status === 'uploading' && (
                <Button buttonStyle="secondary" onClick={() => void upload.pause()}>
                  Pause upload
                </Button>
              )}
              {status === 'ready' && verifiedDoc && (
                <>
                  <a
                    href={`${apiRoute}/documents/${verifiedDoc.id}/file`}
                    data-testid="verified-document-download-link"
                  >
                    Download verified PDF (#{verifiedDoc.id})
                  </a>
                  <Button
                    buttonStyle="secondary"
                    onClick={() => {
                      window.location.reload()
                    }}
                  >
                    Refresh document list
                  </Button>
                </>
              )}
              <Button
                buttonStyle="secondary"
                disabled={busy}
                onClick={() => closeModal(DRAWER_SLUG)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
