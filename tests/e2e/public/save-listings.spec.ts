import { expect, test, type Page } from '@playwright/test'
import { installApiMocks } from '../../helpers/api-mocks'
import { seedAuthenticatedRole } from '../../helpers/auth'
import { expectNoAxeViolations } from '../../helpers/accessibility'
import { waitForRouteReady } from '../../helpers/route-smoke'
import { brokeredPublicListing, listing, users } from '../../fixtures/test-data'

const heart = (page: Page, title = listing.title) => page.getByRole('button', { name: `Save ${title}` })
const savedHeart = (page: Page, title = listing.title) => page.getByRole('button', { name: `Remove ${title} from saved properties` })

/** Records POST/DELETE calls to the saved-properties endpoint for one listing. */
async function recordSaveCalls(page: Page, id = listing.id) {
  const calls: string[] = []
  await page.route(`**/api/my/saved-properties/${id}`, async (route) => {
    calls.push(route.request().method())
    await route.fulfill({ json: { message: 'OK' } })
  })
  return calls
}

test('buyer saves and unsaves a listing from its card in the catalog', async ({ page }) => {
  await installApiMocks(page, 'buyer', { 'GET my/saved-properties': 'empty' })
  const calls = await recordSaveCalls(page)
  await seedAuthenticatedRole(page, 'buyer')
  await page.goto('/properties')
  await waitForRouteReady(page)

  await heart(page).click()
  await expect(savedHeart(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('saved-notice')).toContainText(`Saved “${listing.title}”`)
  await expect(page).toHaveURL(/\/properties$/)

  await savedHeart(page).click()
  await expect(heart(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByTestId('saved-notice')).toContainText(`Removed “${listing.title}”`)
  expect(calls).toEqual(['POST', 'DELETE'])
  await expectNoAxeViolations(page)
})

test('card heart shows listings the buyer already saved, on the home page too', async ({ page }) => {
  await installApiMocks(page, 'buyer')
  await seedAuthenticatedRole(page, 'buyer')
  await page.goto('/')
  await waitForRouteReady(page)
  await expect(savedHeart(page).first()).toHaveAttribute('aria-pressed', 'true')
})

test('property page shows Saved for a saved listing and unsaves it', async ({ page }) => {
  await installApiMocks(page, 'buyer')
  const calls = await recordSaveCalls(page)
  await seedAuthenticatedRole(page, 'buyer')
  await page.goto(`/properties/${listing.id}`)
  await waitForRouteReady(page)

  const button = page.getByRole('button', { name: 'Saved' })
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await button.click()
  await expect(page.getByRole('button', { name: 'Save Property' })).toHaveAttribute('aria-pressed', 'false')
  expect(calls).toEqual(['DELETE'])
})

test('a visitor who taps the heart signs in and the listing is saved for them', async ({ page }) => {
  await installApiMocks(page, 'buyer', { 'GET my/saved-properties': 'empty' })
  const calls = await recordSaveCalls(page)
  await page.goto('/properties')
  await waitForRouteReady(page)

  await heart(page).click()
  await expect(page).toHaveURL(/\/login\?redirect=(%2F|\/)properties$/)
  await page.getByLabel(/email/i).fill(users.buyer.email)
  await page.locator('#login-password').fill('E2e-test-password-2026')
  await page.getByRole('button', { name: /sign in/i }).click()

  await expect(page).toHaveURL(/\/properties$/)
  await expect(page.getByTestId('saved-notice')).toContainText(`Saved “${listing.title}”`)
  await expect(savedHeart(page)).toHaveAttribute('aria-pressed', 'true')
  expect(calls).toEqual(['POST'])
})

test('administrators see no save buttons', async ({ page }) => {
  await installApiMocks(page, 'admin')
  await seedAuthenticatedRole(page, 'admin')
  await page.goto('/properties')
  await waitForRouteReady(page)
  await expect(page.locator('.property-card').first()).toBeVisible()
  await expect(page.getByTestId('save-button')).toHaveCount(0)

  await page.goto(`/properties/${listing.id}`)
  await waitForRouteReady(page)
  await expect(page.getByRole('heading', { name: listing.title })).toBeVisible()
  await expect(page.getByTestId('save-button')).toHaveCount(0)
})

test('publishers can save other listings but not their own', async ({ page }) => {
  await installApiMocks(page, 'broker', {
    'GET properties': { scenario: 'success', body: { data: [listing, brokeredPublicListing], meta: { current_page: 1, last_page: 1, per_page: 50, total: 2 } } },
    [`GET properties/${brokeredPublicListing.id}`]: { scenario: 'success', body: { data: brokeredPublicListing } },
    'GET my/saved-properties': 'empty',
  })
  await seedAuthenticatedRole(page, 'broker')
  await page.goto('/properties')
  await waitForRouteReady(page)
  await expect(heart(page)).toBeVisible()
  await expect(page.getByRole('link', { name: new RegExp(brokeredPublicListing.title) })).toBeVisible()
  await expect(heart(page, brokeredPublicListing.title)).toHaveCount(0)

  await page.goto(`/properties/${brokeredPublicListing.id}`)
  await waitForRouteReady(page)
  await expect(page.getByRole('heading', { name: brokeredPublicListing.title })).toBeVisible()
  await expect(page.getByTestId('save-button')).toHaveCount(0)
})

test('listing and publisher pages have no social share buttons', async ({ page }) => {
  await installApiMocks(page, undefined, {
    [`GET properties/${brokeredPublicListing.id}`]: { scenario: 'success', body: { data: brokeredPublicListing } },
    [`GET publishers/${users.broker.id}`]: { scenario: 'success', body: { data: brokeredPublicListing.publisher } },
  })
  for (const path of [`/properties/${brokeredPublicListing.id}`, `/publishers/${users.broker.id}`]) {
    await page.goto(path)
    await waitForRouteReady(page)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('group', { name: /share/i })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /facebook/i })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /copy link|share/i })).toHaveCount(0)
  }
})

test('Send an inquiry is the main contact action and jumps to the form', async ({ page }) => {
  await installApiMocks(page, undefined, {
    [`GET properties/${brokeredPublicListing.id}`]: { scenario: 'success', body: { data: brokeredPublicListing } },
  })
  await page.goto(`/properties/${brokeredPublicListing.id}`)
  await waitForRouteReady(page)
  await expect(page.getByText('Or contact directly')).toBeVisible()
  await page.getByRole('button', { name: 'Send an inquiry' }).click()
  await expect(page.locator('#send-inquiry')).toBeInViewport()
})

for (const role of ['owner', 'broker'] as const) {
  test(`${role} workspace keeps saved properties, sent inquiries and issue reports inside the dashboard`, async ({ page }) => {
    await installApiMocks(page, role)
    await seedAuthenticatedRole(page, role)
    await page.goto(`/${role}/dashboard`)
    await waitForRouteReady(page)
    const nav = page.getByRole('navigation', { name: 'Dashboard navigation' })
    await expect(nav.getByRole('link', { name: 'Browse Properties' })).toHaveCount(0)
    await expect(nav.getByRole('link', { name: 'Inquiries I Sent' })).toHaveAttribute('href', `/${role}/sent-inquiries`)
    await expect(nav.getByRole('link', { name: 'Report an Issue' })).toHaveAttribute('href', `/${role}/report-issue`)
    await expect(nav.getByRole('link', { name: 'Saved Properties' })).toHaveAttribute('href', `/${role}/saved-properties`)

    await page.goto(`/${role}/saved-properties`)
    await expect(page.getByRole('heading', { level: 1, name: 'Saved Properties' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Dashboard navigation' })).toBeAttached()
    await expect(page.getByRole('link', { name: /Riverside Commercial Space|View property/ }).first()).toBeVisible()

    await page.goto(`/${role}/sent-inquiries`)
    await expect(page.getByRole('heading', { level: 1, name: 'Inquiries I Sent' })).toBeVisible()
    // The publisher sent this inquiry as a buyer, so they can open and reply to the conversation.
    await page.getByRole('button', { name: 'View Conversation' }).first().click()
    const thread = page.getByRole('dialog')
    await expect(thread.getByRole('alert')).toHaveCount(0)
    await thread.locator('#buyer-conversation-reply').fill('I can arrange a viewing on Friday.')
    await thread.getByRole('button', { name: /^send$/i }).click()
    await expect(thread.getByText('I can arrange a viewing on Friday.')).toBeVisible()
    await thread.getByRole('button', { name: /close/i }).click()
    await page.goto(`/${role}/report-issue`)
    await expect(page.getByRole('heading', { level: 1, name: 'Report an Issue' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Dashboard navigation' })).toBeAttached()
  })
}

test('the website navbar has no Account button for publishers, only Dashboard and Sign Out', async ({ page }) => {
  await installApiMocks(page, 'owner')
  await seedAuthenticatedRole(page, 'owner')
  await page.goto('/properties')
  await waitForRouteReady(page)
  const header = page.getByRole('banner')
  const toggle = header.getByRole('button', { name: /toggle navigation/i })
  if (await toggle.isVisible()) await toggle.click()
  await expect(header.getByRole('button', { name: 'Dashboard' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Account', exact: true })).toHaveCount(0)
  await expect(header.getByRole('link', { name: 'Saved Properties' })).toHaveAttribute('href', '/buyer/saved-properties')
})
