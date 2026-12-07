import { describe, expect, it, vi } from 'vitest'
import { PROFILE_PICTURE_MAX_BYTES, PROFILE_PICTURE_MIME_TYPES, validateProfilePicture } from '@/collections/People'
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
const reqWithMedia = (media: unknown) => ({ payload: { findByID: vi.fn(async () => media) } }) as never
describe('profile picture refusal (FR-014 / SC-010 / A3)', () => {
  it('accepted formats JPEG/PNG/WebP; limit 5 MB', () => {
    expect([...PROFILE_PICTURE_MIME_TYPES]).toEqual(['image/jpeg','image/png','image/webp'])
    expect(PROFILE_PICTURE_MAX_BYTES).toBe(5 * 1024 * 1024)
  })
  it('non-image refused naming picture', async () => {
    const msg = await validateProfilePicture(1, { req: reqWithMedia({ mimeType:'text/plain', filesize:100 }) })
    expect(msg).not.toBe(true); expect(String(msg)).toMatch(/picture/i); expect(String(msg)).toMatch(/JPEG, PNG, or WebP/)
  })
  it('over 5 MB refused', async () => {
    const msg = await validateProfilePicture(1, { req: reqWithMedia({ mimeType:'image/png', filesize: PROFILE_PICTURE_MAX_BYTES + 1 }) })
    expect(msg).not.toBe(true); expect(String(msg)).toMatch(/5 MB/)
  })
  it('valid under 5 MB accepted', async () => {
    for (const mimeType of PROFILE_PICTURE_MIME_TYPES)
      expect(await validateProfilePicture(1, { req: reqWithMedia({ mimeType, filesize: 1234 }) })).toBe(true)
  })
})
