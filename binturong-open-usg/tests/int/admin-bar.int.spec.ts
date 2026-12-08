// @vitest-environment jsdom
import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useSelectedLayoutSegments: () => ['posts'],
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

vi.mock('@/utilities/getURL', () => ({
  getClientSideURL: () => 'http://localhost:3000',
}))

vi.mock('@payloadcms/admin-bar', () => ({
  PayloadAdminBar: ({
    onAuthChange,
    userProps,
  }: {
    onAuthChange?: (user: { id: string; email: string; name?: string }) => void
    userProps?: { style?: React.CSSProperties }
  }) => {
    React.useEffect(() => {
      onAuthChange?.({ id: '1', email: 'juan@example.com', name: 'Juan Dela Cruz' })
    }, [onAuthChange])
    return React.createElement(
      'a',
      {
        'data-testid': 'payload-user',
        href: '/admin/collections/users/1',
        style: userProps?.style,
      },
      'juan@example.com',
    )
  },
}))

import { AdminBar } from '@/components/AdminBar'

afterEach(cleanup)

describe('frontend admin bar identity', () => {
  it('welcomes the signed-in user by name and email, and hides the email-only link', async () => {
    const { findByText, getByTestId } = render(React.createElement(AdminBar))

    const welcome = await findByText('Welcome, Juan Dela Cruz (juan@example.com)')
    expect(welcome.getAttribute('href')).toBe('http://localhost:3000/admin/collections/users/1')
    expect(getByTestId('payload-user').style.display).toBe('none')
  })
})
