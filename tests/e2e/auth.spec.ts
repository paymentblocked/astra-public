import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('login form validates empty fields', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Sign In' }).click()
    await expect(page.getByText('Please enter a valid email address')).toBeVisible()
    await expect(page.getByText('Password is required')).toBeVisible()
  })

  test('login form shows error for invalid credentials', async ({ page }) => {
    await page.goto('/login')
    await page.getByPlaceholder('Email or Username').fill('invalid@example.com')
    await page.getByPlaceholder('Password', { exact: true }).fill('wrongpassword')
    await page.getByRole('button', { name: 'Sign In' }).click()
    // Repeated runs can trip the login rate limit, which shows a different message
    await expect(
      page.getByText(/invalid email or password|too many login attempts/i)
    ).toBeVisible({ timeout: 15000 })
  })

  test('signup page has required form elements', async ({ page }) => {
    await page.goto('/signup')
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
    await expect(page.getByLabel('Username', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Full Name', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Email', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
  })

  test('forgot password page loads', async ({ page }) => {
    await page.goto('/forgot-password')
    await expect(page.getByRole('heading', { name: /forgot password/i })).toBeVisible()
    await expect(page.getByPlaceholder('Email', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Send reset link' })).toBeVisible()
  })

  test('protected route redirects to login', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
  })
})
