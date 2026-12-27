import { test, expect, type Page, type TestInfo } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function scan(page: Page, info: TestInfo) {
  await page.evaluate(() => document.fonts.ready)
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  await info.attach('axe-report', {
    body: JSON.stringify(result, null, 2),
    contentType: 'application/json',
  })
  const violations = result.violations.map((rule) => ({
    rule: rule.id,
    impact: rule.impact,
    nodes: rule.nodes.map((node) => ({ target: node.target, issue: node.failureSummary })),
  }))
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([])
}

const destinations = [
  'Overview', 'My subjects', 'My progress', 'Assessment', 'Concept explorer',
  'Knowledge map', 'Mistake journal', 'Assessment history', 'Learning plan',
  'My notebook', 'Ask SYNAPSE', 'Learning evidence',
]

for (const destination of destinations) {
  test(`accessibility: ${destination}`, async ({ page }, info) => {
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Main navigation' })
    const item = nav.getByRole('button', { name: destination, exact: true })
    await item.click()
    await expect(item).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('main').getByRole('heading', { level: 1 }).first()).toBeVisible()
    await scan(page, info)
  })
}

test('keyboard navigation, skip link and modal focus containment', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Toggle navigation' })
  await expect(page.locator('#workspace-navigation')).toHaveAttribute('inert', '')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await toggle.focus()
  await page.keyboard.press('Enter')
  const drawer = page.getByRole('dialog', { name: 'Workspace navigation' })
  const close = drawer.getByRole('button', { name: 'Close navigation menu' })
  const last = drawer.getByRole('button', { name: 'Learning evidence', exact: true })
  await expect(close).toBeFocused()
  await expect(page.locator('.unified-body')).toHaveAttribute('inert', '')
  await page.keyboard.press('Shift+Tab')
  await expect(last).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await scan(page, info)
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(drawer).toHaveCount(0)
  await expect(page.locator('.unified-body')).not.toHaveAttribute('inert', '')
  await toggle.click()
  await drawer.getByRole('button', { name: 'My subjects', exact: true }).click()
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'My subjects', exact: true })).toBeVisible()
})

test('narrow lesson with reduced motion', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Motion: off' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('button', { name: 'My subjects', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search subjects' }).fill('algebra')
  await page.getByRole('button', { name: 'Open subject: Algebra', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Learning workspace' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321)
  await scan(page, info)
})

test('accessibility: consented learning pilot form', async ({ page }, info) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Learning evidence', exact: true }).click()
  await page.getByLabel('I voluntarily agree to store my assessment results on this browser.').check()
  const pilot = page.getByRole('region', { name: 'Linux learning pilot' })
  await expect(pilot.getByRole('button', { name: 'Save assessment' })).toBeVisible()
  await scan(page, info)
})
