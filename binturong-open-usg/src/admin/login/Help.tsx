import Link from 'next/link'

import { adminCopy } from '@/admin/copy'
import { googleSSOConfig } from '@/auth/supabaseRequest'
import './index.scss'

/** Below the password form: how to get an account, and a way back to the public site. */
export default function LoginHelp() {
  return (
    <div className="login-help">
      <p>{googleSSOConfig() ? adminCopy.loginHelpGoogle : adminCopy.loginHelpPassword}</p>
      <Link href="/">{adminCopy.viewSite}</Link>
    </div>
  )
}
