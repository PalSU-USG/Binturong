'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ChevronDown, Contrast, LogOut, User, UserCircle2 } from 'lucide-react'
import { useAuth, useConfig, useTheme } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'

import './index.scss'

const roleLabels: Record<string, string> = {
  editor: 'Editor',
  publisher: 'Publisher',
  admin: 'Admin',
  super_admin: 'Super-admin',
}

/**
 * Compact account dropdown in the USG top bar: identity summary, My account,
 * Theme toggle (light / dark / match device), and Sign out.
 */
export default function AccountMenu() {
  const { user } = useAuth()
  const { config } = useConfig()
  const { theme, autoMode, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!user) return null

  const role = typeof user.role === 'string' ? (roleLabels[user.role] ?? user.role) : 'Staff'
  const name = typeof user.name === 'string' && user.name.trim() ? user.name : role
  const email = typeof user.email === 'string' ? user.email : ''
  const adminRoute = config.routes.admin
  const accountHref = formatAdminURL({ adminRoute, path: config.admin.routes.account })
  const logoutHref = formatAdminURL({ adminRoute, path: config.admin.routes.logout })

  const themeLabel = autoMode
    ? 'Theme: match device'
    : theme === 'dark'
      ? 'Theme: dark'
      : 'Theme: light'

  const cycleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        className="account-menu__trigger"
        aria-label={`Account menu (${role})`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <UserCircle2 size={16} aria-hidden="true" />
        <span className="account-menu__role-label">{role}</span>
        <ChevronDown size={13} aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" aria-label="Account" className="account-menu__popover">
          <div className="account-menu__identity">
            <div className="account-menu__name">{name}</div>
            <div className="account-menu__meta">
              {role}
              {email ? ` · ${email}` : ''}
            </div>
          </div>

          <a
            role="menuitem"
            className="account-menu__item"
            href={accountHref}
            onClick={() => setOpen(false)}
          >
            <User size={15} aria-hidden="true" />
            <span>My account</span>
          </a>

          <button
            type="button"
            role="menuitem"
            className="account-menu__item"
            onClick={cycleTheme}
          >
            <Contrast size={15} aria-hidden="true" />
            <span>{themeLabel}</span>
          </button>

          <a
            role="menuitem"
            className="account-menu__item"
            href={logoutHref}
            onClick={() => setOpen(false)}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out</span>
          </a>
        </div>
      )}
    </div>
  )
}
