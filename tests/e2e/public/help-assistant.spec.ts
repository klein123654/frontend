import { expect, test, type Page } from '@playwright/test'
import { installApiMocks } from '../../helpers/api-mocks'
import { seedAuthenticatedRole } from '../../helpers/auth'
import { expectNoAxeViolations } from '../../helpers/accessibility'
import { waitForRouteReady } from '../../helpers/route-smoke'

const launcher = (page: Page) => page.getByTestId('charles-launcher')
const panel = (page: Page) => page.getByRole('dialog', { name: 'Charles' })

async function mockAssistant(page: Page, body: unknown, status = 200) {
  const requests: Record<string, unknown>[] = []
  await page.route('**/api/assistant/chat', async (route) => {
    requests.push(route.request().postDataJSON() as Record<string, unknown>)
    await route.fulfill({ status, json: body })
  })
  return requests
}

test('a visitor asks Charles for help and follows the suggested page link', async ({ page }) => {
  await installApiMocks(page)
  const requests = await mockAssistant(page, {
    reply: 'Tap the heart on any listing card to save it!',
    ai_written: true,
    links: [{ label: 'Saved properties', path: '/buyer/saved-properties' }],
  })
  await page.goto('/properties')
  await waitForRouteReady(page)

  await launcher(page).click()
  await expect(panel(page)).toBeVisible()
  await expect(panel(page)).toContainText("Hi! I'm Charles")
  await expect(page.getByLabel('Ask Charles a question')).toBeFocused()
  await expectNoAxeViolations(page)

  await panel(page).getByRole('button', { name: 'How do I save a property?' }).click()
  await expect(panel(page)).toContainText('Tap the heart on any listing card to save it!')
  expect(requests[0]).toEqual({ messages: [{ role: 'user', content: 'How do I save a property?' }], page: '/properties' })

  await page.getByLabel('Ask Charles a question').fill('Thanks! And where do I find them?')
  await page.getByLabel('Ask Charles a question').press('Enter')
  await expect.poll(() => requests.length).toBe(2)
  expect((requests[1].messages as unknown[]).length).toBe(3)

  await panel(page).getByRole('link', { name: /saved properties/i }).first().click()
  await expect(page).toHaveURL(/\/(buyer\/saved-properties|login)/)
})

test('Charles shows a written help answer when the AI is unavailable', async ({ page }) => {
  await installApiMocks(page)
  await mockAssistant(page, { reply: 'On the Log In page press Forgot password.', ai_written: false, links: [{ label: 'Reset password', path: '/forgot-password' }] })
  await page.goto('/')
  await waitForRouteReady(page)
  await launcher(page).click()
  await page.getByLabel('Ask Charles a question').fill('I forgot my password')
  await panel(page).getByRole('button', { name: 'Send' }).click()
  await expect(panel(page)).toContainText('Forgot password')
  await expect(panel(page)).toContainText('Quick help answer')
  await expect(panel(page).getByRole('link', { name: /reset password/i })).toHaveAttribute('href', '/forgot-password')
})

test('Charles explains politely when too many questions are sent', async ({ page }) => {
  await installApiMocks(page)
  await mockAssistant(page, { message: 'Too Many Attempts.' }, 429)
  await page.goto('/')
  await waitForRouteReady(page)
  await launcher(page).click()
  await page.getByLabel('Ask Charles a question').fill('hello')
  await page.getByLabel('Ask Charles a question').press('Enter')
  await expect(panel(page)).toContainText('wait a minute')
})

test('a visitor who reaches the daily chat limit is invited to sign in', async ({ page }) => {
  await installApiMocks(page)
  await mockAssistant(page, { message: "You've reached today's limit for visitors.", type: 'guest_limit' }, 429)
  await page.goto('/properties')
  await waitForRouteReady(page)
  await launcher(page).click()
  await page.getByLabel('Ask Charles a question').fill('hello')
  await page.getByLabel('Ask Charles a question').press('Enter')
  await expect(panel(page)).toContainText("today's chat limit for visitors")
  await expect(panel(page).getByRole('link', { name: /log in/i })).toHaveAttribute('href', '/login?redirect=%2Fproperties')
  await expect(panel(page).getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register?redirect=%2Fproperties')
})

test('Escape closes the chat and the conversation survives reopening', async ({ page }) => {
  await installApiMocks(page)
  await mockAssistant(page, { reply: 'Happy to help!', ai_written: true, links: [] })
  await page.goto('/')
  await waitForRouteReady(page)
  await launcher(page).click()
  await page.getByLabel('Ask Charles a question').fill('hello')
  await page.getByLabel('Ask Charles a question').press('Enter')
  await expect(panel(page)).toContainText('Happy to help!')
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(launcher(page)).toBeFocused()
  await launcher(page).click()
  await expect(panel(page)).toContainText('Happy to help!')
  await panel(page).getByRole('button', { name: 'Start over' }).click()
  await expect(panel(page)).not.toContainText('Happy to help!')
})

test('publishers get publishing suggestions inside their workspace', async ({ page }) => {
  await installApiMocks(page, 'owner')
  await seedAuthenticatedRole(page, 'owner')
  await page.goto('/owner/dashboard')
  await waitForRouteReady(page)
  await launcher(page).click()
  await expect(panel(page).getByRole('button', { name: 'How do I add a property?' })).toBeVisible()
  await expect(panel(page).getByRole('button', { name: 'How do I save a property?' })).toHaveCount(0)
})
