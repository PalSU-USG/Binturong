import React from 'react'
import { redirect } from 'next/navigation'
import { DefaultTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'

import { getActiveAccount } from '@/access/activeAccount'
import { hasRole } from '@/access/roles'
import { loadSiteManagementData } from './queries'
import SiteManagementClient from './SiteManagementClient'
import './index.scss'

export default async function SiteManagement({
  initPageResult,
  params,
  searchParams,
}: AdminViewServerProps) {
  const actor = await getActiveAccount(initPageResult.req)
  if (!initPageResult?.permissions?.canAccessAdmin || !actor) {
    redirect(initPageResult?.req?.user ? '/admin/unauthorized' : '/admin/login')
  }
  if (!hasRole(actor.role, 'admin')) {
    redirect('/admin/unauthorized')
  }

  const result = await loadSiteManagementData(initPageResult.req)

  return (
    <DefaultTemplate
      i18n={initPageResult.req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={initPageResult.req.payload}
      permissions={initPageResult.permissions}
      req={initPageResult.req}
      searchParams={searchParams}
      user={initPageResult.req.user ?? undefined}
      visibleEntities={{
        collections: initPageResult.visibleEntities?.collections ?? [],
        globals: initPageResult.visibleEntities?.globals ?? [],
      }}
    >
      {result.ok ? (
        <SiteManagementClient data={result.data} />
      ) : (
        <div className="site-mgmt">
          <p role="alert" className="site-mgmt__alert">
            {result.error}
          </p>
        </div>
      )}
    </DefaultTemplate>
  )
}
