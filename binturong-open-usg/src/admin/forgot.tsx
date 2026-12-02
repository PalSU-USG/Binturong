import { ForgotPasswordView } from '../../node_modules/@payloadcms/next/dist/views/ForgotPassword/index.js'
import { RenderServerComponent } from '@payloadcms/ui/elements/RenderServerComponent'
import React from 'react'
import type { AdminViewServerProps } from 'payload'

export default async function ForgotPasswordBranded(props: AdminViewServerProps) {
  const { initPageResult } = props
  const { req } = initPageResult
  return (
    <>
      <div className="login__brand">
        <RenderServerComponent
          Component={req.payload.config.admin.components?.graphics?.Logo}
          importMap={req.payload.importMap}
          serverProps={{
            i18n: req.i18n,
            locale: initPageResult.locale,
            params: undefined,
            payload: req.payload,
            permissions: initPageResult.permissions,
            searchParams: undefined,
            user: req.user,
          }}
        />
      </div>
      <ForgotPasswordView {...props} />
    </>
  )
}
