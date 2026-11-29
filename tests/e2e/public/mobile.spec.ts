import { expect, test, type Page } from '@playwright/test'
import { installApiMocks } from '../../helpers/api-mocks'
import { seedAuthenticatedRole } from '../../helpers/auth'
import { expectNoAxeViolations } from '../../helpers/accessibility'
import { waitForRouteReady } from '../../helpers/route-smoke'
import { listing } from '../../fixtures/test-data'

// A small phone (iPhone SE size) in every browser engine.
test.use({ viewport: { width: 375, height: 740 }, hasTouch: true })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('butuanspaces_charles_nudged', '1'))
})

async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
}

test('catalog shows results first and opens filters in a bottom sheet', async ({ page }) => {
  await installApiMocks(page)
  await page.goto('/properties')
  await waitForRouteReady(page)

  const sheet = page.getByRole('complementary', { name: 'Filters' })
  await expect(sheet).toBeHidden()
  await expect(page.getByRole('link', { name: /Riverside Commercial Space/ }).first()).toBeVisible()
  await noSidewaysScroll(page)

  const toggle = page.getByRole('button', { name: /^Filters/ })
  await toggle.click()
  await expect(sheet).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await sheet.getByLabel('Property Type').selectOption('Warehouses')
  await expect(page).toHaveURL(/type=Warehouses/)
  await sheet.getByRole('button', { name: /^Show \d+ propert/ }).click()
  await expect(sheet).toBeHidden()
  await expect(toggle).toContainText('1')

  await toggle.click()
  await expect(sheet).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(toggle).toBeFocused()
})

test('property page has a bottom action bar and the help robot sits above it', async ({ page }) => {
  await installApiMocks(page)
  await page.goto(`/properties/${listing.id}`)
  await waitForRouteReady(page)

  const bar = page.getByTestId('mobile-actions')
  await expect(bar).toBeVisible()
  await expect(bar).toContainText('₱50,000')
  const barBox = await bar.boundingBox()
  const robotBox = await page.getByTestId('charles-launcher').boundingBox()
  expect(robotBox!.y + robotBox!.height).toBeLessThanOrEqual(barBox!.y)

  await page.getByTestId('charles-launcher').click()
  const chatBox = await page.getByRole('dialog', { name: 'Charles' }).boundingBox()
  expect(chatBox!.y).toBeGreaterThanOrEqual(0)
  await page.keyboard.press('Escape')

  await bar.getByRole('button', { name: 'Inquire now' }).click()
  await expect(page.locator('#send-inquiry')).toBeInViewport()
  await expectNoAxeViolations(page)
})

test('form fields use 16px text so phones do not zoom in', async ({ page }) => {
  await installApiMocks(page)
  await page.goto('/login')
  await waitForRouteReady(page)
  for (const field of [page.getByLabel(/email/i), page.locator('#login-password')]) {
    expect(await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16)
  }
})

test('publishers manage listings as cards with large buttons on a phone', async ({ page }) => {
  await installApiMocks(page, 'owner')
  await seedAuthenticatedRole(page, 'owner')
  await page.goto('/owner/properties')
  await waitForRouteReady(page)

  const cards = page.getByRole('list', { name: 'Property listings' })
  await expect(cards.getByRole('listitem').first()).toContainText(listing.title)
  await expect(page.locator('.properties-table')).toHaveCount(0)
  const edit = cards.getByRole('link', { name: `Edit ${listing.title}` })
  expect((await edit.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await noSidewaysScroll(page)

  const menu = page.getByRole('button', { name: /Menu/ })
  await expect(menu).toContainText('My Properties')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(menu).toBeInViewport()
})

test('inquiry pages show readable summary cards and inquiry cards', async ({ page }) => {
  await installApiMocks(page, 'owner')
  await seedAuthenticatedRole(page, 'owner')
  await page.goto('/owner/inquiries')
  await waitForRouteReady(page)
  const total = page.locator('.summary-card').first()
  await expect(total).toContainText('Total Inquiries')
  expect(await total.evaluate((el) => getComputedStyle(el).borderStyle)).toBe('solid')
  await expect(page.getByRole('list', { name: 'Inquiries' }).getByRole('button', { name: /View inquiry from/ })).toBeVisible()
  await noSidewaysScroll(page)
})
