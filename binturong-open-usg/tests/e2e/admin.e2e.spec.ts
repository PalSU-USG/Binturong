import { test, expect, Page } from '@playwright/test'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page

  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(120000)
    await seedTestUser()

    const context = await browser.newContext()
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('/admin')
    await expect(page).toHaveURL('/admin')
    const dashboardArtifact = page.locator('span[title="Dashboard"]').first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async () => {
    await page.goto('/admin/collections/users')
    await expect(page).toHaveURL('/admin/collections/users')
    const listViewArtifact = page.locator('h1', { hasText: 'Accounts' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('/admin/collections/pages/create')
    await expect(page).toHaveURL(/\/admin\/collections\/pages\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="title"]')
    await expect(editViewArtifact).toBeVisible()
  })

  test('sidebar logout is a text nav item, not an icon', async () => {
    await page.goto('/admin/browse-by-folder')
    await expect(page).toHaveURL(/\/admin\/browse-by-folder/)
    // The custom logout renders as a nav__link inside the nav__controls area.
    const logout = page.locator('.nav__controls a.nav__link')
    await expect(logout).toBeVisible()
    await expect(logout).toHaveText('Log out')
    await expect(logout.locator('svg')).toHaveCount(0)
    await expect(logout).toHaveAttribute('href', '/admin/logout')
    // It must span the sidebar like the other nav list items, not shrink to content.
    const logoutBox = await logout.boundingBox()
    const pagesBox = await page.locator('a.nav__link#nav-pages').boundingBox()
    expect(logoutBox?.width).toBeCloseTo(pagesBox?.width ?? 0, 0)
  })
})
