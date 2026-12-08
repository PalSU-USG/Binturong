'use client'

import type { PayloadAdminBarProps, PayloadMeUser } from '@payloadcms/admin-bar'

import { cn } from '@/utilities/ui'
import { useSelectedLayoutSegments } from 'next/navigation'
import { PayloadAdminBar } from '@payloadcms/admin-bar'
import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

import './index.scss'

import { getClientSideURL } from '@/utilities/getURL'

const baseClass = 'admin-bar'

const collectionLabels = {
  pages: {
    plural: 'Pages',
    singular: 'Page',
  },
  posts: {
    plural: 'Posts',
    singular: 'Post',
  },
  projects: {
    plural: 'Projects',
    singular: 'Project',
  },
}

const Title: React.FC = () => <span>Dashboard</span>

/** `me` returns the full user document; the package type only names id and email. */
type AdminUser = PayloadMeUser & { name?: string | null }

const displayName = (user: AdminUser): string => {
  const name = typeof user?.name === 'string' ? user.name.trim() : ''
  return name ? `${name} (${user.email})` : (user?.email ?? '')
}

export const AdminBar: React.FC<{
  adminBarProps?: PayloadAdminBarProps
}> = (props) => {
  const { adminBarProps } = props || {}
  const segments = useSelectedLayoutSegments()
  const [show, setShow] = useState(false)
  const [user, setUser] = useState<AdminUser>()
  const collection = (
    collectionLabels[segments?.[1] as keyof typeof collectionLabels] ? segments[1] : 'pages'
  ) as keyof typeof collectionLabels
  const router = useRouter()
  const cmsURL = getClientSideURL()

  const onAuthChange = React.useCallback((me: PayloadMeUser) => {
    const current = me as AdminUser
    setUser(current ?? null)
    setShow(Boolean(current?.id))
  }, [])

  return (
    <div
      className={cn(baseClass, 'py-2 bg-black text-white', {
        block: show,
        hidden: !show,
      })}
    >
      <div className="container flex flex-wrap items-center gap-x-4">
        {user?.id && (
          <a
            className="text-white"
            href={`${cmsURL}/admin/collections/users/${user.id}`}
            rel="noopener noreferrer"
            target="_blank"
          >
            Welcome, {displayName(user)}
          </a>
        )}
        <PayloadAdminBar
          {...adminBarProps}
          className="py-2 text-white"
          classNames={{
            controls: 'font-medium text-white',
            logo: 'text-white',
            user: 'text-white',
          }}
          cmsURL={cmsURL}
          userProps={{ style: { display: 'none' } }}
          collectionSlug={collection}
          collectionLabels={{
            plural: collectionLabels[collection]?.plural || 'Pages',
            singular: collectionLabels[collection]?.singular || 'Page',
          }}
          logo={<Title />}
          onAuthChange={onAuthChange}
          onPreviewExit={() => {
            fetch('/next/exit-preview').then(() => {
              router.push('/')
              router.refresh()
            })
          }}
          style={{
            backgroundColor: 'transparent',
            flex: '1 1 auto',
            minWidth: 0,
            padding: 0,
            position: 'relative',
            width: 'auto',
            zIndex: 'unset',
          }}
        />
      </div>
    </div>
  )
}
