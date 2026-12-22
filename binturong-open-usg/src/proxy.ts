import { NextResponse, type NextRequest } from 'next/server'

import { createAuthRequest, hasSSOSession } from '@/auth/supabaseRequest'
import { maintenanceResponse } from '@/maintenance'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  // Temporary production hold. Revert this change to restore the normal switch.
  if (process.env.VERCEL_ENV === 'production' || process.env.MAINTENANCE_MODE?.trim() === '1') {
    const isRead = request.method === 'GET' || request.method === 'HEAD'
    if (isRead && (pathname === '/brand/usg-emblem.png' || pathname === '/brand/campus-gate.png'))
      return NextResponse.next()
    return maintenanceResponse(request.method, pathname === '/api' || pathname.startsWith('/api/'))
  }

  // Retain the existing SSO refresh scope when maintenance mode is off.
  if (pathname.startsWith('/api/') || pathname.startsWith('/auth/') || pathname.includes('.'))
    return NextResponse.next()

  if (!hasSSOSession(request.headers)) return NextResponse.next()
  const refreshResponse = new NextResponse()
  const auth = createAuthRequest(request.headers, refreshResponse, request)
  if (!auth) return NextResponse.next()

  // Server components cannot persist refreshed cookies. Forward them in both directions here.
  await auth.client.auth.getClaims()
  const response = NextResponse.next({ request: { headers: request.headers } })
  for (const [name, value] of refreshResponse.headers) response.headers.append(name, value)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = {
  matcher: ['/((?!_next/).*)'],
}
