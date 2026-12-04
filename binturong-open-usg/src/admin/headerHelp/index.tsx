import React from 'react'
import Link from 'next/link'
import { HelpCircle } from 'lucide-react'

import './index.scss'

/** Compact "?" help button in the admin top bar, linking to the step-by-step how-to page. */
export default function HeaderHelp() {
  return (
    <Link
      className="header-help"
      href="/admin/how-to"
      aria-label="Help: how do I?"
      title="Help: how do I?"
    >
      <HelpCircle size={17} aria-hidden="true" />
    </Link>
  )
}
