import { describe, expect, it, vi } from 'vitest'

import {
  PROFILE_PICTURE_MAX_BYTES,
  PROFILE_PICTURE_MIME_TYPES,
  validateProfilePicture,
} from '@/collections/People'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

// A minimal fake req whose payload.findByID returns the given media record.
const reqWithMedia = (media: unknown) =>
  ({ payload: { findByID: vi.fn(async () => media) } }) as never

describe('profile picture refusal (FR-014 / SC-010 / Contract A3)', () => {
  it('accepted formats are exactly JPEG, PNG, WebP; limit is 5 MB', () => {
    expect([...PROFILE_PICTURE_MIME_TYPES]).toEqual(['image/jpeg', 'image/png', 'image/webp'])
    expect(PROFILE_PICTURE_MAX_BYTES).toBe(5 * 1024 * 1024)
  })

  it('a supplied non-image file is refused, naming the picture field', async () => {
    const req = reqWithMedia({ mimeType: 'text/plain', filesize: 100 })
    const msg = await validateProfilePicture(1, { req })
    expect(msg).not.toBe(true)
    expect(String(msg)).toMatch(/picture/i)
    expect(String(msg)).toMatch(/JPEG, PNG, or WebP/)
  })

  it('a file over 5 MB is refused', async () => {
    const req = reqWithMedia({ mimeType: 'image/png', filesize: PROFILE_PICTURE_MAX_BYTES + 1 })
    const msg = await validateProfilePicture(1, { req })
    expect(msg).not.toBe(true)
    expect(String(msg)).toMatch(/5 MB/)
  })

  it('a valid JPEG/PNG/WebP under 5 MB is accepted', async () => {
    for (const mimeType of PROFILE_PICTURE_MIME_TYPES) {
      const req = reqWithMedia({ mimeType, filesize: 1234 })
      expect(await validateProfilePicture(1, { req })).toBe(true)
    }
  })

  it('an unknown media reference is refused', async () => {
    const req = ({ payload: { findByID: vi.fn(async () => { throw new Error('nope') }) } }) as never
    expect(await validateProfilePicture(99, { req })).not.toBe(true)
  })

  it('omission returns true from the field validator (absence handled by `required`, enforced at publish)', async () => {
    const req = reqWithMedia(null)
    expect(await validateProfilePicture(undefined, { req })).toBe(true)
    expect(await validateProfilePicture(null, { req })).toBe(true)
  })
})

// Nothing is persisted on refusal: field-level validation runs before the row is written.
// (FR-014 "no person row created"; Confirmed at publish via validateSavedCandidateFields.)
