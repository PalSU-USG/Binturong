'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, LogOut, Monitor, Moon, Sun, User, UserCircle2 } from 'lucide-react'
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
 * Disclosure popover in the USG top bar: identity summary, My account,
 * Theme toggle (light / dark), and Sign out.
 */
export default function AccountMenu() {
  const { user } = useAuth()
  const { config } = useConfig()
  const { theme, autoMode, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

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

  useEffect(() => {
    if (!autoMode) return
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      // @payloadcms/ui ThemeProvider handles 'auto' at runtime (clears cookie + re-reads OS scheme).
      setTheme('auto' as unknown as 'light')
    }
    mql.addEventListener('change', sync)
    return () => mql.removeEventListener('change', sync)
  }, [autoMode, setTheme])

  if (!user) return null

  const role = typeof user.role === 'string' ? (roleLabels[user.role] ?? user.role) : 'Staff'
  const name = typeof user.name === 'string' && user.name.trim() ? user.name : role
  const email = typeof user.email === 'string' ? user.email : ''
  const adminRoute = config.routes.admin
  const accountHref = formatAdminURL({ adminRoute, path: config.admin.routes.account })
  const logoutHref = formatAdminURL({ adminRoute, path: config.admin.routes.logout })

  const activeTheme: 'light' | 'system' | 'dark' = autoMode
    ? 'system'
    : theme === 'dark'
      ? 'dark'
      : 'light'

  const selectTheme = (choice: 'light' | 'system' | 'dark') => {
    if (choice === 'system') {
      // @payloadcms/ui ThemeProvider handles 'auto' at runtime even though its .d.ts omits it.
      setTheme('auto' as unknown as 'light')
    } else {
      setTheme(choice)
    }
  }

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        className="account-menu__trigger"
        aria-label={`Account (${role})`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <UserCircle2 size={16} aria-hidden="true" />
        <span className="account-menu__role-label">{role}</span>
        <ChevronDown size={13} aria-hidden="true" />
      </button>

      {open && (
        <div id={panelId} className="account-menu__popover">
          <div className="account-menu__identity">
            <div className="account-menu__name">{name}</div>
            <div className="account-menu__meta">
              {role}
              {email ? ` · ${email}` : ''}
            </div>
          </div>

          <a className="account-menu__item" href={accountHref} onClick={() => setOpen(false)}>
            <User size={15} aria-hidden="true" />
            <span>My account</span>
          </a>

          <div className="account-menu__theme" role="group" aria-label="Admin color theme">
            {(
              [
                { value: 'light', label: 'Light', Icon: Sun },
                { value: 'system', label: 'System', Icon: Monitor },
                { value: 'dark', label: 'Dark', Icon: Moon },
              ] as const
            ).map(({ value, label, Icon }) => {
              const active = activeTheme === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  className={`account-menu__theme-btn${active ? ' account-menu__theme-btn--active' : ''}`}
                  onClick={() => selectTheme(value)}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>

          <a className="account-menu__item" href={logoutHref} onClick={() => setOpen(false)}>
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out</span>
          </a>
        </div>
      )}
    </div>
  )
}
