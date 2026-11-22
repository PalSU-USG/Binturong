import { test, expect } from '@playwright/test'
import { getPayload, type Payload } from 'payload'
import config from '../../src/payload.config'
import {
  createAccessFixtures,
  fixturePassword,
  removeTestAccounts,
} from '../helpers/accessFixtures'
import { login } from '../helpers/login'

test.describe('add an issuance dialog', () => {
  test.setTimeout(180000)
  let payload: Payload
  let fixtures: Awaited<ReturnType<typeof createAccessFixtures>>

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    fixtures = await createAccessFixtures(payload)
  })

  test.afterAll(async () => {
    if (payload && fixtures)
      await removeTestAccounts(
        payload,
        Object.values(fixtures.users).map(({ id }) => id),
      )
  })

  test('opens the issuance form as a centered dialog over the list', async ({ page }) => {
    await login({ page, user: { email: fixtures.users.editor.email, password: fixturePassword } })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/admin/collections/issuances')
    const add = page.getByRole('button', { name: 'Add an issuance', exact: true })
    const dialog = page.locator('.drawer[id^="doc-drawer_issuances_"] .drawer__content')
    // The first click can land before hydration on a cold dev server.
    await expect(async () => {
      await add.click()
      await expect(dialog).toBeVisible({ timeout: 2000 })
    }).toPass({ timeout: 60000 })
    await expect(dialog.getByText('Signed PDF')).toBeVisible({ timeout: 30000 })
    await expect(dialog.getByText('First, fill in “Issued by” above.')).toBeVisible()

    const box = (await dialog.boundingBox())!
    expect(box.width).toBeLessThanOrEqual(960)
    expect(Math.abs(box.x + box.width / 2 - 640)).toBeLessThan(4)
  })
})
