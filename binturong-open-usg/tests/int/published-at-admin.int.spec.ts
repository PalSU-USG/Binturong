import { describe, expect, it } from 'vitest'
import { Posts } from '@/collections/Posts'

it('customizes dayAndTime without changing publishedAt persistence', () => {
  const field = Posts.fields.find(
    (f) => f.type === 'date' && 'name' in f && f.name === 'publishedAt',
  )
  if (!field || field.type !== 'date') throw new Error('publishedAt date field missing')

  expect(field.name).toBe('publishedAt')
  expect(field.label).toBe('Date shown to readers')
  expect(field.admin?.position).toBe('sidebar')
  expect(field.admin?.date).toMatchObject({
    pickerAppearance: 'dayAndTime',
    displayFormat: 'MMMM d, yyyy h:mm a',
    timeFormat: 'h:mm a',
    timeIntervals: 15,
    overrides: { popperPlacement: 'bottom-end' },
  })
})
