import { expect, test } from '@playwright/test'

const ssoConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() &&
  process.env.SSO_ALLOWED_DOMAIN?.trim(),
)

test('the login page names the USG staff sign-in instead of template text', async ({ page }) => {
  await page.goto('/admin/login')
  // The first visit compiles the admin in dev mode.
  await expect(page.getByRole('heading', { level: 1, name: 'Staff sign-in' })).toBeVisible({
    timeout: 60_000,
  })
  await expect(page.getByText('PSU University Student Government', { exact: true })).toBeVisible()
  await expect(page.getByText('Welcome to your dashboard')).toHaveCount(0)
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByRole('link', { name: 'View the site' })).toHaveAttribute('href', '/')
  await expect(
    page.getByText(
      ssoConfigured
        ? 'No account yet? Sign in with your campus Google account to ask for access.'
        : 'No account yet? Ask a USG administrator.',
    ),
  ).toBeVisible()
  if (!ssoConfigured) {
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toHaveCount(0)
    await expect(page.getByText('or use your password')).toHaveCount(0)
  }
})

test('the login page fits a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/admin/login')
  await expect(page.getByRole('heading', { level: 1, name: 'Staff sign-in' })).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
