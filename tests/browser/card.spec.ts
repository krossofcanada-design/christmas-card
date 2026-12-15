import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => expect.soft(error.message).toBe(''))
  page.on('response', response => expect.soft(response.status(), response.url()).toBeLessThan(400))
})

test('mouse light, paced scrolling, scene links and return to top', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.censer canvas')).toBeVisible()
  await page.mouse.move(320, 250)
  await expect(page.locator('.cursor-light')).toHaveCSS('--lx', '320px')
  const top = () => page.locator('main').evaluate(el => el.getBoundingClientRect().top)
  await page.mouse.wheel(0, 600)
  await expect.poll(top).toBeCloseTo(-200, 0)
  await page.mouse.wheel(0, -300)
  await expect.poll(top).toBeCloseTo(-100, 0)
  for (const id of ['annunciation', 'visitation', 'nativity']) {
    await page.goto('/#' + id)
    await expect.poll(() => page.locator('#' + id).evaluate(el =>
      el.getBoundingClientRect().top)).toBeCloseTo(0, 0)
  }
  await page.getByRole('button', { name: 'Back to top' }).click()
  await expect.poll(top).toBe(0)
  await expect(page.locator('#indledning')).toBeFocused()
})

test('seven of 33 candles start lit and wicks respond to keyboard and click', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.art-track')).toBeVisible()
  await page.keyboard.press('End')
  await expect(page.locator('.candles canvas')).toBeVisible()
  const wicks = page.getByRole('button', { name: /^Light candle / })
  await expect(wicks).toHaveCount(26)
  await wicks.first().press('Enter')
  await expect(wicks).toHaveCount(25)
  const box = await wicks.first().boundingBox()
  if (!box) throw Error('Missing wick')
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(wicks).toHaveCount(24)
})

test.describe('touchscreen', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('tapping guides the light and scrolling resumes automatic travel', async ({ page }) => {
    await page.goto('/')
    const light = page.locator('.cursor-light')
    await expect(light).toBeVisible()
    await page.touchscreen.tap(85, 300)
    const x = () => light.evaluate(el => parseFloat(el.style.getPropertyValue('--lx')))
    await expect.poll(x).toBeCloseTo(85, 0)
    await page.evaluate(() => window.scrollBy(0, 900))
    await expect.poll(x).toBeGreaterThan(120)
  })
})
