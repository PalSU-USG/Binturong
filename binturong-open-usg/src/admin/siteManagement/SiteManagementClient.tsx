'use client'

import React, { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useConfig } from '@payloadcms/ui'
import {
  AlertTriangle,
  ArrowRightLeft,
  Bell,
  CheckCircle2,
  Mail,
  Search,
  Shield,
  Tag,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react'

import { issuanceTypes } from '@/records/recordFilters'
import type { SiteManagementData } from './queries'

const roleLabels: Record<string, string> = {
  editor: 'Editor',
  publisher: 'Publisher',
  admin: 'Admin',
  super_admin: 'Super-admin',
}

type ActiveModal = null | 'requests' | 'invite' | 'recordTypes'

export default function SiteManagementClient({ data }: { data: SiteManagementData }) {
  const { config } = useConfig()
  const router = useRouter()
  const [roleHelpOpen, setRoleHelpOpen] = useState(false)
  const [modal, setModal] = useState<ActiveModal>(null)
  const [busyId, setBusyId] = useState<string | number | null>(null)
  const [requestError, setRequestError] = useState('')
  const [invitePending, setInvitePending] = useState(false)
  const [inviteMessage, setInviteMessage] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressedOutsideRef = useRef(false)
  const roleHelpId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (modal) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [modal])

  useEffect(() => {
    if (!roleHelpOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRoleHelpOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [roleHelpOpen])

  const isOutsideDialog = (event: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current
    if (!dialog) return false
    const r = dialog.getBoundingClientRect()
    return (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
  }

  async function approveRequest(id: number | string, role: 'editor' | 'publisher') {
    setBusyId(id)
    setRequestError('')
    try {
      const response = await fetch(`${config.routes.api}/access-requests/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      })
      if (!response.ok) throw new Error('Approval failed')
      router.refresh()
    } catch {
      setRequestError(
        'Could not approve this request. Refresh and check whether the account already exists.',
      )
    } finally {
      setBusyId(null)
    }
  }

  async function dismissRequest(id: number | string) {
    setBusyId(id)
    setRequestError('')
    try {
      const response = await fetch(`${config.routes.api}/access-requests/${id}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Delete failed')
      router.refresh()
    } catch {
      setRequestError('Could not remove this request. Refresh and try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setInvitePending(true)
    setInviteMessage('')
    try {
      const response = await fetch(`${config.routes.api}/users/invite-google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      if (!response.ok) {
        setInviteMessage(
          'Could not create the account. Check the campus email and existing accounts.',
        )
        return
      }
      form.reset()
      setInviteMessage('Account created. Staff can now sign in with Google.')
      router.refresh()
    } catch {
      setInviteMessage('Could not confirm the result. Refresh and check the account list.')
    } finally {
      setInvitePending(false)
    }
  }

  return (
    <div className="site-mgmt">
      <header className="site-mgmt__top">
        <h1 className="site-mgmt__title">Site management</h1>
      </header>

      <div className="site-mgmt__grid">
        <div className="site-mgmt__col">
          <section aria-labelledby="acc-h" className="site-mgmt__card">
            <div className="site-mgmt__card-header">
              <h2 id="acc-h">
                <Users size={16} className="site-mgmt__icon" aria-hidden="true" />
                <span>Accounts</span>
              </h2>
              <div className="site-mgmt__header-actions">
                <button
                  type="button"
                  className="site-mgmt__btn"
                  onClick={() => {
                    setRequestError('')
                    setModal('requests')
                  }}
                >
                  <Mail size={14} aria-hidden="true" />
                  <span>Access requests</span>
                  {data.requests.length > 0 && (
                    <span className="site-mgmt__count">{data.requests.length}</span>
                  )}
                </button>
                <button
                  type="button"
                  className="site-mgmt__btn"
                  onClick={() => {
                    setInviteMessage('')
                    setModal('invite')
                  }}
                >
                  <UserPlus size={14} aria-hidden="true" />
                  <span>Invite by email</span>
                </button>
              </div>
            </div>

            {data.accounts.length === 0 ? (
              <p className="site-mgmt__empty">
                No staff accounts found. Use Invite staff above to add an account.
              </p>
            ) : (
              <div className="site-mgmt__table-wrap">
                <table className="site-mgmt__table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col" className="site-mgmt__role-col">
                        <span className="site-mgmt__role-head">
                          Role
                          <button
                            type="button"
                            className="site-mgmt__help-btn"
                            aria-label="What can each role do?"
                            aria-expanded={roleHelpOpen}
                            aria-controls={roleHelpId}
                            onClick={() => setRoleHelpOpen((prev) => !prev)}
                          >
                            ?
                          </button>
                        </span>
                        {roleHelpOpen && (
                          <div id={roleHelpId} className="site-mgmt__popover">
                            <dl>
                              <div>
                                <dt>Editor</dt> <dd>writes drafts.</dd>
                              </div>
                              <div>
                                <dt>Publisher</dt> <dd>also makes them live.</dd>
                              </div>
                              <div>
                                <dt>Admin</dt> <dd>also manages staff, menu and redirects.</dd>
                              </div>
                              <div>
                                <dt>Super-admin</dt> <dd>also manages admins.</dd>
                              </div>
                            </dl>
                          </div>
                        )}
                      </th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.accounts.map((account) => {
                      const canManageAccount =
                        data.isSuperAdmin ||
                        account.role === 'editor' ||
                        account.role === 'publisher'
                      return (
                        <tr key={account.id}>
                          <td className="site-mgmt__cell-strong">
                            {canManageAccount ? (
                              <a href={account.href}>{account.name}</a>
                            ) : (
                              <span>{account.name}</span>
                            )}
                          </td>
                          <td>{account.email}</td>
                          <td>
                            <span className="site-mgmt__inline">
                              <Shield size={13} className="site-mgmt__icon" aria-hidden="true" />
                              <span>{roleLabels[account.role] ?? account.role}</span>
                            </span>
                          </td>
                          <td className="site-mgmt__cell-muted">
                            {account.disabled ? 'Disabled' : 'Active'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="site-mgmt__col">
          <section aria-labelledby="att-h" className="site-mgmt__card">
            <div className="site-mgmt__card-header">
              <h2 id="att-h">
                <Bell size={16} className="site-mgmt__icon" aria-hidden="true" />
                <span>Needs attention</span>
              </h2>
            </div>
            {data.failedDocuments.length === 0 ? (
              <p className="site-mgmt__empty">
                <CheckCircle2 size={16} className="site-mgmt__ok" aria-hidden="true" />
                <span>Every uploaded PDF passed its check.</span>
              </p>
            ) : (
              <ul className="site-mgmt__list">
                {data.failedDocuments.map((doc) => (
                  <li key={doc.id}>
                    <AlertTriangle size={15} className="site-mgmt__warn" aria-hidden="true" />
                    <a href={doc.href}>{doc.title}</a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="tools-h" className="site-mgmt__card">
            <div className="site-mgmt__card-header">
              <h2 id="tools-h">
                <Wrench size={16} className="site-mgmt__icon" aria-hidden="true" />
                <span>Tools</span>
              </h2>
            </div>
            <ul className="site-mgmt__tools">
              <li>
                <span className="site-mgmt__tool-info">
                  <Tag size={16} className="site-mgmt__icon" aria-hidden="true" />
                  <span>
                    <strong>Record types</strong>
                    <span className="site-mgmt__tool-sub">
                      Executive Order, Resolution, Memorandum (read-only)
                    </span>
                  </span>
                </span>
                <button
                  type="button"
                  className="site-mgmt__btn"
                  onClick={() => setModal('recordTypes')}
                >
                  Open
                </button>
              </li>
              {data.isSuperAdmin && (
                <li>
                  <span className="site-mgmt__tool-info">
                    <Search size={16} className="site-mgmt__icon" aria-hidden="true" />
                    <span>
                      <strong>Search index</strong>
                      <span className="site-mgmt__tool-sub">
                        Inspect indexed public records
                      </span>
                    </span>
                  </span>
                  <Link className="site-mgmt__btn" href="/admin/collections/search">
                    Open
                  </Link>
                </li>
              )}
              <li>
                <span className="site-mgmt__tool-info">
                  <ArrowRightLeft size={16} className="site-mgmt__icon" aria-hidden="true" />
                  <span>
                    <strong>Redirects</strong>
                    <span className="site-mgmt__tool-sub">Keep old links working</span>
                  </span>
                </span>
                <Link className="site-mgmt__btn" href="/admin/collections/redirects">
                  Open
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="site-mgmt-modal-title"
        className="site-mgmt__dialog"
        onClose={() => {
          if (dialogRef.current) dialogRef.current.returnValue = ''
          setModal(null)
        }}
        onPointerDown={(event) => {
          pressedOutsideRef.current = isOutsideDialog(event)
        }}
        onPointerUp={(event) => {
          if (pressedOutsideRef.current && isOutsideDialog(event)) {
            dialogRef.current?.close()
          }
          pressedOutsideRef.current = false
        }}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="site-mgmt__dialog-header">
          <h2 id="site-mgmt-modal-title">
            {modal === 'requests' && 'Access requests'}
            {modal === 'invite' && 'Invite staff by campus email'}
            {modal === 'recordTypes' && 'Record types'}
          </h2>
          <button
            type="button"
            className="site-mgmt__close"
            aria-label="Close dialog"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="site-mgmt__dialog-body">
          {modal === 'requests' && (
            <>
              {requestError && (
                <p role="alert" className="site-mgmt__alert">
                  {requestError}
                </p>
              )}
              {data.requests.length === 0 ? (
                <p className="site-mgmt__empty">
                  No pending access requests. New campus Google sign-in requests appear here.
                </p>
              ) : (
                <ul className="site-mgmt__request-list">
                  {data.requests.map((reqItem) => (
                    <li key={reqItem.id} className="site-mgmt__request-row">
                      <div>
                        <strong>{reqItem.name}</strong>
                        <div className="site-mgmt__cell-muted">{reqItem.email}</div>
                      </div>
                      <div className="site-mgmt__request-actions">
                        <button
                          type="button"
                          className="site-mgmt__btn site-mgmt__btn--accent"
                          disabled={busyId === reqItem.id}
                          onClick={() => approveRequest(reqItem.id, 'editor')}
                        >
                          Approve as Editor
                        </button>
                        <button
                          type="button"
                          className="site-mgmt__btn"
                          disabled={busyId === reqItem.id}
                          onClick={() => approveRequest(reqItem.id, 'publisher')}
                        >
                          Approve as Publisher
                        </button>
                        <button
                          type="button"
                          className="site-mgmt__btn"
                          disabled={busyId === reqItem.id}
                          onClick={() => dismissRequest(reqItem.id)}
                        >
                          Dismiss
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {modal === 'invite' && (
            <form className="site-mgmt__form" onSubmit={submitInvite}>
              <label>
                <span>Campus email</span>
                <input autoComplete="email" name="email" required type="email" />
              </label>
              <label>
                <span>Name</span>
                <input autoComplete="name" name="name" maxLength={160} />
              </label>
              <label>
                <span>Role</span>
                <select name="role" defaultValue="editor">
                  <option value="editor">Editor</option>
                  <option value="publisher">Publisher</option>
                </select>
              </label>
              <div className="site-mgmt__form-actions">
                <button
                  type="submit"
                  className="site-mgmt__btn site-mgmt__btn--accent"
                  disabled={invitePending}
                >
                  {invitePending ? 'Creating...' : 'Create account'}
                </button>
              </div>
              {inviteMessage && (
                <p role="status" className="site-mgmt__status">
                  {inviteMessage}
                </p>
              )}
            </form>
          )}

          {modal === 'recordTypes' && (
            <>
              <p className="site-mgmt__cell-muted">
                Current official issuance types (read-only list).
              </p>
              <ul className="site-mgmt__types">
                {issuanceTypes.map((type) => (
                  <li key={type.value}>
                    <strong>{type.label}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </dialog>
    </div>
  )
}
