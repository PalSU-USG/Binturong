'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { Button, useAuth, useDocumentDrawer } from '@payloadcms/ui'
import { hasRole } from '@/access/roles'
import './AddIssuance.scss'

/** "Add an issuance" on the list: the form opens as a centered dialog over the list. */
export default function AddIssuance() {
  const { user } = useAuth()
  const router = useRouter()
  const [DocumentDrawer, , { openDrawer }] = useDocumentDrawer({ collectionSlug: 'issuances' })
  if (!user || !hasRole(user.role, 'editor')) return null
  return (
    <div className="add-issuance">
      <Button onClick={openDrawer}>Add an issuance</Button>
      <DocumentDrawer onSave={() => router.refresh()} />
    </div>
  )
}
