import { expect, test } from '@playwright/test'

// Exercise the card's own still artwork so smoke and flames cannot vary by frame.
test.use({
  reducedMotion: 'reduce',
  launchOptions: { args: ['--disable-webgl'] },
})

for (const [name, width, height] of [
  ['desktop', 1024, 800],
  ['phone', 390, 844],
] as const) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, hasTouch: name === 'phone' })

    test('artwork and typography', async ({ page }) => {
      await page.goto('/')
      const display = page.getByRole('button', { name: 'Display' })
      await display.click()
      await page.getByRole('switch', { name: 'Reduced Motion', exact: true }).click()
      await page.getByRole('switch', { name: 'Candlelight' }).click()
      await display.click()
      await expect(page.locator('.censer img')).toBeVisible()
      await page.locator('main img').evaluateAll(async images => {
        await Promise.all(images.map(image => {
          const img = image as HTMLImageElement
          img.loading = 'eager'
          return img.decode()
        }))
        await document.fonts.ready
      })
      await page.waitForLoadState('networkidle')
      const views = {
        trinity: '.trinity',
        annunciation: '#annunciation',
        visitation: '#visitation',
        nativity: '#nativity',
        // On the phone the final viewport contains both the icon and stand.
        ...(name === 'desktop' && { 'nativity-icon': '.nativity' }),
        candles: '.candles',
      }
      for (const [subject, selector] of Object.entries(views)) {
        await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'start' }))
        await expect(page).toHaveScreenshot(name + '-' + subject + '.png')
        if (subject === 'annunciation') {
          await display.click()
          await expect(page).toHaveScreenshot(name + '-display.png')
          await display.click()
        }
      }
    })
  })
}
