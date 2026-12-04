'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { Settings } from 'lucide-react'

import { hasRole } from '@/access/roles'

/** Sidebar entry for Site management, shown only to admins and super-admins. */
export default function SiteManagementNavLink() {
  const { user } = useAuth()
  const pathname = usePathname()

  if (!hasRole(typeof user?.role === 'string' ? user.role : undefined, 'admin')) {
    return null
  }

  const active = pathname === '/admin/site-management'

  return (
    <div className="nav-group" style={{ marginTop: '0.75rem' }}>
      <div className="nav-group__toggle" style={{ padding: '0.25rem 0.625rem' }}>
        Manage
      </div>
      <Link
        className="nav__link"
        href="/admin/site-management"
        aria-current={active ? 'page' : undefined}
      >
        <Settings size={15} aria-hidden="true" />
        <span>Site management</span>
      </Link>
    </div>
  )
}
