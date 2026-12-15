import { chromium } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.goto(new URL('./preview.html', import.meta.url).href)
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(image => image.decode()))
    await document.fonts.ready
    if (!document.fonts.check('500 119px Alegreya')) throw Error('Missing Alegreya')
  })
  await page.screenshot({
    path: fileURLToPath(new URL('../public/preview.jpg', import.meta.url)),
    quality: 95,
  })
} finally {
  await browser.close()
}
