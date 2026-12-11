'use client'

import { useRef, useState } from 'react'
import { Upload } from 'tus-js-client'
import { MAX_DOCUMENT_BYTES, TUS_CHUNK_BYTES } from '@/storage/documentLimits'
import type { BeginDocumentUploadResult, ReadyDocumentMetadata } from '@/storage/documentUploads'

export type UploadStatus =
  'idle' | 'initializing' | 'uploading' | 'paused' | 'verifying' | 'ready' | 'failed'

type PendingSession = Extract<BeginDocumentUploadResult, { state: 'pending' }>

export type UploadDetails = {
  title: string
  organizationID: string
  previousVersionID?: string
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback
  const record = payload as {
    errors?: { message?: string }[]
    message?: string
  }
  if (record.errors?.[0]?.message) return record.errors[0].message
  if (typeof record.message === 'string' && record.message) return record.message
  return fallback
}

/**
 * The official PDF upload: begin a session, send the file over TUS (resumable), then ask the
 * server to verify it. Shared by the Official documents toolbar and the issuance file field.
 */
export function useOfficialUpload(apiRoute: string) {
  const [file, setFileState] = useState<File | null>(null)
  const [requestId, setRequestId] = useState<string>(() => crypto.randomUUID())
  const [session, setSession] = useState<PendingSession | null>(null)
  const [status, setStatus] = useState<UploadStatus>('idle')
  const [progress, setProgress] = useState<{ loaded: number; total: number }>({
    loaded: 0,
    total: 0,
  })
  const [transferComplete, setTransferComplete] = useState(false)
  const [verifiedDoc, setVerifiedDoc] = useState<ReadyDocumentMetadata | null>(null)
  const [error, setError] = useState('')
  const uploadRef = useRef<Upload | null>(null)

  /** Details or the file changed: the next start must open a new request. */
  function reset() {
    uploadRef.current = null
    setSession(null)
    setTransferComplete(false)
    setVerifiedDoc(null)
    setRequestId(crypto.randomUUID())
    if (status === 'failed' || status === 'ready') setStatus('idle')
  }

  function setFile(selected: File | null) {
    setFileState(selected)
    setProgress({ loaded: 0, total: selected?.size ?? 0 })
    reset()
  }

  async function finalizeSession(documentID: string | number) {
    setStatus('verifying')
    setError('')
    const response = await fetch(`${apiRoute}/documents/${documentID}/finalize`, {
      method: 'POST',
      credentials: 'include',
    })
    const result = (await response.json()) as ReadyDocumentMetadata
    if (!response.ok) {
      if (response.status === 413 || response.status === 422 || response.status === 409) {
        setStatus('failed')
        setRequestId(crypto.randomUUID())
        setSession(null)
        setTransferComplete(false)
      } else {
        setStatus('paused')
      }
      throw new Error(
        extractErrorMessage(result, 'Official PDF verification could not be completed.'),
      )
    }
    setVerifiedDoc(result)
    setStatus('ready')
    return result
  }

  async function runTusTransfer(pendingSession: PendingSession, selectedFile: File) {
    setStatus('uploading')
    setError('')
    await new Promise<void>((resolve, reject) => {
      const upload = new Upload(selectedFile, {
        endpoint: pendingSession.upload.endpoint,
        retryDelays: [0, 1000, 3000],
        headers: {
          'x-signature': pendingSession.upload.token,
          'x-upsert': 'false',
        },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        metadata: {
          bucketName: pendingSession.upload.bucket,
          objectName: pendingSession.upload.path,
          contentType: 'application/pdf',
          cacheControl: '3600',
        },
        chunkSize: TUS_CHUNK_BYTES,
        onProgress(bytesUploaded, bytesTotal) {
          setProgress({ loaded: bytesUploaded, total: bytesTotal })
        },
        onError(uploadError) {
          reject(uploadError)
        },
        onSuccess() {
          resolve()
        },
      })
      uploadRef.current = upload
      void upload
        .findPreviousUploads()
        .then((previousUploads) => {
          if (previousUploads.length > 0) {
            upload.resumeFromPreviousUpload(previousUploads[0]!)
          }
          upload.start()
        })
        .catch(reject)
    })
    setTransferComplete(true)
    return finalizeSession(pendingSession.documentID)
  }

  /** Starts or resumes; resolves with the verified document, or null after showing an error. */
  async function start({
    title,
    organizationID,
    previousVersionID,
  }: UploadDetails): Promise<ReadyDocumentMetadata | null> {
    setError('')
    if (!file) {
      setError('Choose a PDF file to upload.')
      return null
    }
    if (file.size <= 0 || file.size > MAX_DOCUMENT_BYTES) {
      setError(
        `Official PDF files must be between 1 byte and ${MAX_DOCUMENT_BYTES.toLocaleString()} bytes.`,
      )
      return null
    }
    if (!organizationID) {
      setError('Choose an organization for this official document.')
      return null
    }
    const orgID: string | number =
      typeof organizationID === 'string' && /^[0-9a-fA-F]{24}$/.test(organizationID)
        ? organizationID
        : Number(organizationID)
    if (
      !(typeof orgID === 'string' && orgID) &&
      !(typeof orgID === 'number' && Number.isInteger(orgID) && orgID >= 1)
    ) {
      setError('Choose an organization for this official document.')
      return null
    }
    if (!title.trim()) {
      setError('Enter a document title.')
      return null
    }

    try {
      let activeSession = session
      if (!activeSession) {
        setStatus('initializing')
        const beginRes = await fetch(`${apiRoute}/documents/begin-upload`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            organization: orgID,
            originalFilename: file.name,
            ...(previousVersionID
              ? {
                  previousVersion: /^[0-9a-fA-F]{24}$/.test(previousVersionID)
                    ? previousVersionID
                    : Number(previousVersionID),
                }
              : {}),
            requestId,
          }),
        })
        const beginBody = (await beginRes.json()) as BeginDocumentUploadResult
        if (!beginRes.ok) {
          setStatus('idle')
          throw new Error(
            extractErrorMessage(beginBody, 'Could not initialize the official document upload.'),
          )
        }
        if (beginBody.state === 'ready') return await finalizeSession(beginBody.documentID)
        activeSession = beginBody
        setSession(activeSession)
      }

      if (transferComplete) return await finalizeSession(activeSession.documentID)
      return await runTusTransfer(activeSession, file)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'The document upload was interrupted. You can resume or retry.',
      )
      setStatus((current) => (current === 'failed' || current === 'ready' ? current : 'paused'))
      return null
    }
  }

  async function pause() {
    if (uploadRef.current && status === 'uploading') {
      await uploadRef.current.abort()
      setStatus('paused')
    }
  }

  const busy = status === 'initializing' || status === 'uploading' || status === 'verifying'
  const percent =
    progress.total > 0 ? Math.min(100, Math.round((progress.loaded / progress.total) * 100)) : 0

  return {
    file,
    setFile,
    reset,
    start,
    pause,
    status,
    progress,
    percent,
    busy,
    verifiedDoc,
    error,
    setError,
  }
}
