import { expect, test } from '@playwright/test'
import { installApiMocks } from '../../helpers/api-mocks'
import { seedAuthenticatedRole } from '../../helpers/auth'
import { waitForRouteReady } from '../../helpers/route-smoke'
import { brokerListing, inquiry, pendingListing } from '../../fixtures/test-data'
import { RegisterPage } from '../../pages/register.page'

/** On a slow connection every screen says it is loading, never "nothing here", and buttons can't be pressed twice. */
test.describe('loading feedback', () => {
  test('owner inquiries say they are loading instead of "no inquiries"', async ({ page }) => {
    await installApiMocks(page, 'owner', { 'GET my/inquiries': { scenario: 'loading', delayMs: 1200 } })
    await seedAuthenticatedRole(page, 'owner')
    await page.goto('/owner/inquiries')
    await expect(page.getByText('Loading inquiries…')).toBeVisible()
    await expect(page.getByText(/no inquiries found/i)).toHaveCount(0)
    await expect(page.getByText(inquiry.name).first()).toBeVisible()
    await expect(page.getByText('Loading inquiries…')).toHaveCount(0)
  })

  test('broker listing details say they are loading instead of "not found"', async ({ page }) => {
    await installApiMocks(page, 'broker', { 'GET my/properties': { scenario: 'loading', delayMs: 1200 } })
    await seedAuthenticatedRole(page, 'broker')
    await page.goto(`/broker/listings/${brokerListing.id}`)
    await expect(page.getByText('Loading listing…')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Listing Not Found' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Listing Details' })).toBeVisible()
  })

  test('admin approvals load first, then the approve button shows progress and blocks double clicks', async ({ page }) => {
    await installApiMocks(page, 'admin', {
      'GET admin/properties': { scenario: 'loading', delayMs: 1200 },
      [`PATCH admin/properties/${pendingListing.id}`]: { scenario: 'success', body: { data: { ...pendingListing, status: 'published' } }, delayMs: 1200 },
    })
    await seedAuthenticatedRole(page, 'admin')
    await page.goto('/admin/properties')
    await expect(page.getByText('Loading listings…')).toBeVisible()
    await expect(page.getByText(/no listings match/i)).toHaveCount(0)

    await page.getByRole('button', { name: `Review ${pendingListing.title}` }).click()
    await page.getByRole('button', { name: 'Approve Listing' }).click()
    const approving = page.getByRole('button', { name: 'Approving…' })
    await expect(approving).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Reject Listing' })).toBeDisabled()
    await expect(page.getByRole('dialog').getByRole('status')).toContainText(/listing approved/i)
  })

  test('the create-account button shows progress and cannot be pressed twice', async ({ page }) => {
    let registrations = 0
    await installApiMocks(page, 'buyer', { 'POST register': { scenario: 'loading', delayMs: 1200 } })
    page.on('request', (request) => {
      if (request.url().endsWith('/api/register') && request.method() === 'POST') registrations++
    })
    const register = new RegisterPage(page)
    await register.open('/register')
    await register.name.fill('Dana Buyer')
    await register.email.fill('dana.slow@example.test')
    await register.phone.fill('09171234567')
    await register.password.fill('Password123')
    await register.confirmation.fill('Password123')
    await register.terms.check()
    await register.submitButton.click()
    const creating = page.getByRole('button', { name: 'Creating account…' })
    await expect(creating).toBeDisabled()
    await creating.click({ force: true })
    await expect(page.getByRole('status').filter({ hasText: /account created/i })).toBeVisible()
    expect(registrations).toBe(1)
  })

  test('a slow page change shows the top progress bar', async ({ page }) => {
    await installApiMocks(page)
    await page.route(/AboutView/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1200))
      await route.continue()
    })
    await page.goto('/')
    await waitForRouteReady(page)
    await page.getByRole('contentinfo').getByRole('link', { name: /about/i }).click()
    await expect(page.getByTestId('navigation-progress')).toBeVisible()
    await expect(page).toHaveURL(/\/about$/)
    await expect(page.getByTestId('navigation-progress')).toHaveCount(0)
  })
})
