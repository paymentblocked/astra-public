import { test, expect } from '@playwright/test'

test.describe('Storefront', () => {
  test('marketing page loads', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Astra/)
    // Check for main heading with partial match
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/storefront/i)
  })

  test('pricing page loads', async ({ page }) => {
    await page.goto('/pricing')
    await expect(page).toHaveTitle(/Pricing/)
    // Check for pricing cards (exact, because "$190" also contains "$19")
    await expect(page.getByText('$19', { exact: true })).toBeVisible()
    await expect(page.getByText('$190', { exact: true })).toBeVisible()
  })

  test('invalid username shows 404', async ({ page }) => {
    await page.goto('/nonexistent-user-xyz-123')
    await expect(page.getByText('404')).toBeVisible()
  })

  test('placeholder legal pages load', async ({ page }) => {
    await page.goto('/terms')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Terms of Service')
    await page.goto('/privacy')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Privacy Policy')
  })

  test('robots, sitemap and manifest are public', async ({ request }) => {
    for (const path of ['/robots.txt', '/sitemap.xml', '/manifest.webmanifest']) {
      const response = await request.get(path, { maxRedirects: 0 })
      expect(response.status(), path).toBe(200)
    }
  })

  test('login page loads', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByPlaceholder('Email or Username')).toBeVisible()
    await expect(page.getByPlaceholder('Password', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible()
  })

  test('signup page loads', async ({ page }) => {
    await page.goto('/signup')
    await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible()
  })
})
