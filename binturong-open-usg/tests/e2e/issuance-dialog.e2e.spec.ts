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
    await expect(dialog).toHaveCSS('opacity', '1')
    await expect(dialog.getByText('First, fill in “Issued by” above.')).toBeVisible()

    const box = (await dialog.boundingBox())!
    expect(box.width).toBeLessThanOrEqual(960)
    expect(Math.abs(box.x + box.width / 2 - 640)).toBeLessThan(4)
    await page.setViewportSize({ width: 400, height: 641 })
    await expect(dialog).toBeInViewport()
    const narrow = (await dialog.boundingBox())!
    expect(narrow.x).toBeGreaterThan(0)
    expect(narrow.x + narrow.width).toBeLessThan(400)
    const evidence = process.env.HOME_SCREENSHOT_DIR
    if (evidence)
      await dialog.screenshot({
        path: `${evidence}/admin-issuance-400.png`,
        animations: 'disabled',
      })
  })

  test('keeps publishing help above the headline and the editor tabs within 400px', async ({
    page,
  }) => {
    await login({
      page,
      user: { email: fixtures.users.publisher.email, password: fixturePassword },
    })
    await page.setViewportSize({ width: 400, height: 641 })
    await page.goto('/admin/collections/posts/create')
    const steps = page.getByText('Publishing steps', { exact: true })
    await expect(async () => {
      await steps.click()
      await expect(steps.locator('..')).toHaveAttribute('open', '', { timeout: 1500 })
    }).toPass({ timeout: 30000 })
    const help = (await steps.locator('..').boundingBox())!
    const headline = (await page.getByRole('textbox', { name: 'Headline' }).boundingBox())!
    expect(help.y + help.height).toBeLessThan(headline.y)
    const sharing = await page.getByRole('button', { name: 'Search and sharing' }).boundingBox()
    expect(sharing!.x + sharing!.width).toBeLessThanOrEqual(400)
    const evidence = process.env.HOME_SCREENSHOT_DIR
    if (evidence)
      await page.locator('main').screenshot({ path: `${evidence}/admin-notice-400.png` })

    await page.locator('#field-publishedAt input').click()
    const calendar = page.locator('.react-datepicker')
    await expect(calendar).toBeVisible()
    const calendarBox = (await calendar.boundingBox())!
    expect(calendarBox.x).toBeGreaterThanOrEqual(0)
    expect(calendarBox.x + calendarBox.width).toBeLessThanOrEqual(400)
    const times = (await calendar.locator('.react-datepicker__time-container').boundingBox())!
    expect(times.width).toBeGreaterThanOrEqual(calendarBox.width - 4)
    if (evidence) await calendar.screenshot({ path: `${evidence}/admin-calendar-400.png` })
    await page.keyboard.press('Escape')

    await page.getByText('Choose from existing', { exact: true }).click()
    const media = page.locator('.drawer--is-open .drawer__content')
    await expect(media).toBeVisible()
    await expect(media).toHaveCSS('opacity', '1')
    const mediaBox = (await media.boundingBox())!
    expect(mediaBox.x).toBeGreaterThanOrEqual(0)
    expect(mediaBox.x + mediaBox.width).toBeLessThanOrEqual(400)
    if (evidence)
      await media.screenshot({ path: `${evidence}/admin-media-400.png`, animations: 'disabled' })
  })

  test('keeps the official PDF upload drawer inside the phone viewport', async ({ page }) => {
    await login({ page, user: { email: fixtures.users.editor.email, password: fixturePassword } })
    await page.setViewportSize({ width: 400, height: 641 })
    await page.goto('/admin/collections/documents')
    const form = page.getByTestId('document-upload-drawer')
    await expect(async () => {
      await page.getByRole('button', { name: 'Upload official PDF', exact: true }).click()
      await expect(form).toBeVisible({ timeout: 1500 })
    }).toPass({ timeout: 30000 })
    const dialog = form.locator('xpath=ancestor::div[contains(@class,"drawer__content")][last()]')
    await expect(dialog).toHaveCSS('opacity', '1')
    const box = (await dialog.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(400)
    const evidence = process.env.HOME_SCREENSHOT_DIR
    if (evidence)
      await dialog.screenshot({ path: `${evidence}/admin-upload-400.png`, animations: 'disabled' })
  })
})
