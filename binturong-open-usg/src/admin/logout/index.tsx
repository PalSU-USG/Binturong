'use client'

import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { useConfig, useTranslation } from '@payloadcms/ui'
import './index.scss'

const baseClass = 'nav'

/** The sidebar logout link, styled like the other nav items instead of a bare icon. */
export default function LogoutButton() {
  const { t } = useTranslation()
  const { config } = useConfig()
  const { admin: { routes: { logout } }, routes: { admin } } = config

  return (
    <a
      className={`${baseClass}__link`}
      href={formatAdminURL({ adminRoute: admin, path: logout })}
    >
      {t('authentication:logOut')}
    </a>
  )
}
