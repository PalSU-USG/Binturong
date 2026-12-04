'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard } from 'lucide-react'

/** Top-level Dashboard entry at the top of the admin sidebar. */
export default function DashboardNavLink() {
  const pathname = usePathname()
  const active = pathname === '/admin' || pathname === '/admin/'

  return (
    <Link
      className="nav__link nav__link--dashboard"
      href="/admin"
      aria-current={active ? 'page' : undefined}
    >
      <LayoutDashboard size={15} aria-hidden="true" />
      <span>Dashboard</span>
    </Link>
  )
}
