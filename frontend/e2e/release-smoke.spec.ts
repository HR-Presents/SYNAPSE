import { test, expect } from '@playwright/test'

const backend = process.env.SYNAPSE_E2E_API_URL || 'http://127.0.0.1:8000/api/v1'

test('live backend health', async ({ request }) => {
  const response = await request.get(`${backend}/health`)

  expect(response.ok()).toBeTruthy()

  const health = await response.json()

  expect(health.status).toBe('healthy')
  expect(health.service).toBe('SYNAPSE')
})

test('live intelligence provider', async ({ request }) => {
  const response = await request.get(`${backend}/health/intelligence`)

  expect(response.ok()).toBeTruthy()

  const health = await response.json()

  expect(health.status).toBe('available')
  expect(health.provider).toBe('ollama')
  expect(health.model_available).toBe(true)
})

test('live curriculum availability', async ({ request }) => {
  const response = await request.get(`${backend}/topics`)

  expect(response.ok()).toBeTruthy()

  const payload = await response.json()

  const topics = Array.isArray(payload) ? payload : payload.topics

  expect(Array.isArray(topics)).toBe(true)
  expect(topics).toHaveLength(20)
})

test('desktop application renders without runtime exceptions', async ({ page }) => {
  const errors: string[] = []

  page.on('pageerror', (error) => {
    errors.push(error.message)
  })

  await page.setViewportSize({
    width: 1440,
    height: 900,
  })

  await page.goto('/')

  await expect(
    page.getByRole('button', {
      name: 'My subjects',
      exact: true,
    }),
  ).toBeVisible()

  await page.screenshot({
    path: 'test-results/desktop-overview.png',
    fullPage: true,
  })

  expect(errors).toEqual([])
})

test('subject navigation survives browser refresh', async ({ page }) => {
  await page.goto('/')

  await page
    .getByRole('button', {
      name: 'My subjects',
      exact: true,
    })
    .click()

  await expect
    .poll(async () => {
      return page.evaluate(() => {
        const raw = localStorage.getItem('synapse:workspace-navigation:v1')

        return raw ? JSON.parse(raw).page : null
      })
    })
    .toBe('My subjects')

  await page.reload()

  await expect
    .poll(async () => {
      return page.evaluate(() => {
        const raw = localStorage.getItem('synapse:workspace-navigation:v1')

        return raw ? JSON.parse(raw).page : null
      })
    })
    .toBe('My subjects')

  await page.screenshot({
    path: 'test-results/subjects-restored.png',
    fullPage: true,
  })
})

for (const viewport of [
  { width: 1366, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
]) {
  test(`responsive layout ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)

    await page.goto('/')

    await expect(page.locator('body')).toBeVisible()

    await page.evaluate(async () => {
      await document.fonts.ready
    })

    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }))

    await page.screenshot({
      path: `test-results/responsive-${viewport.width}.png`,
      fullPage: true,
    })

    expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 2)
  })
}
