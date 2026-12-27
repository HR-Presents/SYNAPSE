import { test, expect } from '@playwright/test'

test('direct opening, saved lesson recovery, and separate diagnostic action', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'My subjects', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search subjects' }).fill('algebra')
  await page.getByRole('button', { name: 'Open subject: Algebra', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Learning workspace' })).toBeVisible()
  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  const heading = await page.locator('.lesson-concept-heading h2').innerText()
  await page.getByLabel('Personal notes for this concept').fill('Saved lesson note')
  await page.reload()
  await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  await expect(page.getByLabel('Personal notes for this concept')).toHaveValue('Saved lesson note')
  await page.getByRole('button', { name: 'Return to workspace', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search subjects' }).fill('linux')
  await page
    .getByRole('button', { name: 'Start assessment: Linux fundamentals', exact: true })
    .click()
  await expect(page.getByRole('button', { name: 'Begin live assessment' })).toBeVisible()
})

test('mobile course picker and navigation fit the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('button', { name: 'My subjects', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search subjects' }).fill('programming')
  await page.getByRole('button', { name: 'Open subject: Programming', exact: true }).click()
  await page.getByLabel('Current lesson').selectOption('1')
  await expect(page.getByRole('heading', { name: 'Variables and Types' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(392)
})
