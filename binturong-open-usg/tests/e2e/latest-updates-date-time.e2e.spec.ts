import { randomUUID } from 'node:crypto'
import { test, expect, type Page } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { syntheticContent } from '../helpers/contentFixtures'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

// Feature #11 Task 3: browser smoke for the `latest-updates` `Date shown to readers`
// (`publishedAt`) `@payloadcms/ui` react-datepicker — date-then-time order, `2:15 PM`,
// no horizontal crop, saved `publishedAt` minute `:15`, then public render.
//
// Selectors target the actual installed `react-datepicker@7.6.0` DOM (`react-datepicker__*`)
// inside `@payloadcms/ui@3.90.2`; the illustrative non-underscore names from the brief are
// kept as `.or()` fallbacks. Assertions are unchanged.
//
// Uses existing admin fixtures (`seedTestUser` + `login`) against synthetic test data in the
// `.env.test` `binturong_test` database. No valuable data; no image-input requirement; no
// `migrate`/`migrate:reset`; no secrets. UTC browser timezone keeps `2:15 PM` -> `:15` UTC.

// react-datepicker rendered class names (actual installed DOM) + illustrative aliases.
const POPPER = '.react-datepicker-popper'
const TIME_LIST = '.react-datepicker__time-list, .react-datepicker-time-list'
const TIME_LIST_ITEM = '.react-datepicker__time-list-item, .react-datepicker-time-list-item'
const ENABLED_DAY =
  '.react-datepicker__day:not(.react-datepicker__day--disabled), ' +
  '.react-datepicker-day:not(.react-datepicker-day--disabled)'

// `@payloadcms/ui` renders `.date-time-picker` + a react-datepicker `<input>` inside
// `#field-publishedAt` (`.field__wrap`); the `FieldLabel` `for` is not reliably linked to
// the input id, so target the actual installed DOM as fallback.
const DATE_INPUT =
  '#field-publishedAt input, [id^="field-publishedAt"] input, .field-publishedAt input, ' +
  '.date-time-picker__input-wrapper input'

async function noHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )
}

test.describe('latest-updates date + time picker smoke', () => {
  test.use({ timezoneId: 'UTC' })
  test.setTimeout(120000)

  let payload: Payload
  let page: Page
  let updateID: number | null = null
  let updateSlug = ''

  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(120000)
    await seedTestUser()
    payload = await getPayload({ config })

    const marker = randomUUID().replaceAll('-', '').slice(0, 8)
    const title = `Synthetic Feature 11 smoke ${marker}`
    updateSlug = `feature-11-smoke-${marker}`

    // Existing synthetic `latest-updates` with required fields; no hero image needed.
    const created = await payload.db.create({
      collection: 'posts',
      data: {
        title,
        slug: updateSlug,
        generateSlug: false,
        content: syntheticContent,
        _status: 'published',
        publishedAt: '2026-01-15T09:00:00.000Z',
      },
    })
    updateID = Number(created.id)

    const context = await browser.newContext({ timezoneId: 'UTC' })
    page = await context.newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    if (payload && updateID != null) {
      await payload.db
        .deleteVersions({ collection: 'posts', where: { parent: { equals: updateID } } })
        .catch(() => undefined)
      await payload.db
        .deleteOne({ collection: 'posts', where: { id: { equals: updateID } } })
        .catch(() => undefined)
    }
    await cleanupTestUser()
  })

  test('date then time -> no horizontal crop, 2:15 PM, saved :15, public render', async ({
    browser,
  }) => {
    expect(updateID).not.toBeNull()

    await page.goto(`/admin/collections/posts/${updateID}`)

    // If a stale document lock dialog appears, take over (own synthetic doc).
    const lock = page.getByRole('dialog', { name: 'document-locked', exact: true })
    await page.addLocatorHandler(lock, async () => {
      await lock.getByRole('button', { name: 'Take over', exact: true }).click()
    })

    // `Date shown to readers` field (label kept; selector adjusted to installed DOM).
    const date = page
      .getByLabel('Date shown to readers', { exact: true })
      .or(page.locator(DATE_INPUT))
      .first()
    await expect(date).toBeVisible()

    // Open the picker.
    await date.click()
    const popper = page.locator(POPPER)
    await popper.waitFor({ state: 'visible' })

    // Date -> time order in separate user actions.
    // First select a day...
    await page.getByRole('button', { name: 'Next Month' }).click()
    await page.locator(ENABLED_DAY).first().click()

    // ...then select a time in a separate action.
    const time = page.locator(TIME_LIST).first()
    await time.waitFor({ state: 'visible' })

    // Time list visible implies popper open; no horizontal crop while time is open,
    // including `.react-datepicker-popper` + `.react-datepicker-time-list`; no swipe left.
    expect(await popper.isVisible()).toBe(true)
    const innerWidth = await page.evaluate(() => window.innerWidth)
    expect(await noHorizontalOverflow(page)).toBe(true)
    const popperBox = await popper.boundingBox()
    if (popperBox) {
      expect(popperBox.x).toBeGreaterThanOrEqual(0)
      expect(popperBox.x + popperBox.width).toBeLessThanOrEqual(innerWidth)
    }
    const timeBox = await time.boundingBox()
    if (timeBox) {
      expect(timeBox.x).toBeGreaterThanOrEqual(0)
      expect(timeBox.x + timeBox.width).toBeLessThanOrEqual(innerWidth)
    }

    await time
      .locator(TIME_LIST_ITEM)
      .filter({ hasText: '2:15 PM' })
      .first()
      .click()

    // `2:15 PM` displayed; no horizontal overflow after selecting time.
    expect(await date.inputValue()).toMatch(/2:15 PM$/)
    expect(await noHorizontalOverflow(page)).toBe(true)

    // Save existing synthetic `latest-updates` with required fields.
    // Close popper before submitting so it cannot intercept clicks.
    await page.keyboard.press('Escape')
    const saved = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/posts/${updateID}`) &&
        response.request().method() === 'PATCH',
    )
    await page.getByRole('button', { name: 'Publish changes', exact: true }).click()
    expect((await saved).ok()).toBe(true)

    // No horizontal overflow on the saved admin view.
    expect(await noHorizontalOverflow(page)).toBe(true)

    // Verify stored `publishedAt`: minute `:15`, seconds zero, still published.
    const stored = await payload.findByID({
      collection: 'posts',
      id: updateID!,
      depth: 0,
      overrideAccess: true,
    })
    expect(stored._status).toBe('published')
    expect(stored.slug).toBe(updateSlug)
    expect(stored.publishedAt).toBeTruthy()
    const storedISO = new Date(stored.publishedAt as string).toISOString()
    expect(new Date(storedISO).getUTCMinutes()).toBe(15)
    expect(new Date(storedISO).getUTCSeconds()).toBe(0)
    // Admin `2:15 PM` retained.
    expect(await date.inputValue()).toMatch(/2:15 PM$/)

    // Public rendering: anonymous public `/posts/<slug>`, `<time datetime>`.
    const anon = await browser.newContext()
    const publicPage = await anon.newPage()
    const publicResponse = await publicPage.goto(`/posts/${updateSlug}`)
    expect(publicResponse?.status()).toBe(200)
    const publishedTime = publicPage.locator('time[datetime]').first()
    await expect(publishedTime).toBeVisible()
    const renderedDateTime = await publishedTime.getAttribute('datetime')
    expect(renderedDateTime).toBeTruthy()
    expect(new Date(renderedDateTime!).toISOString()).toBe(storedISO)
    expect(((await publishedTime.textContent()) ?? '').trim().length).toBeGreaterThan(0)
    expect(await publicPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await anon.close()
  })
})
