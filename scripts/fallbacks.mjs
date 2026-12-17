// Render the actual card in an isolated Chrome profile, using its still poses.
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1080 },
    deviceScaleFactor: 1.6,
  })
  await page.addInitScript(() => {
    localStorage.setItem('card.reducedMotion', 'true')
    // Retain the transparent frame for export only in this capture session.
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      if (type === 'webgl2') options = { ...options, preserveDrawingBuffer: true }
      return getContext.call(this, type, options)
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.addStyleTag({ content: `
    .censer { width: 540px; height: 960px; }
    .candles { width: 1010px; height: 720px; }
  ` })
  const renders = []
  for (const name of ['censer', 'candles']) {
    const canvas = page.locator('.' + name + '[data-ready="true"] canvas')
    await page.locator('.' + name).evaluate(el => el.scrollIntoView({ block: 'center' }))
    await canvas.waitFor({ timeout: 60000 })
    const data = await canvas.evaluate(async el => {
      const rect = el.getBoundingClientRect()
      const detail = { x: rect.left + rect.width * 0.65, y: rect.top + rect.height * 0.48 }
      window.dispatchEvent(new CustomEvent('candlelightmove', { detail }))
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const url = el.toDataURL('image/webp', 0.96)
      if (!url.startsWith('data:image/webp;base64,')) throw Error('WebP export failed')
      return url.split(',')[1]
    })
    const bytes = Buffer.from(data, 'base64')
    if (bytes.length < 10000) throw Error('Unexpectedly small render for ' + name)
    renders.push([name, bytes])
  }
  for (const [name, bytes] of renders) {
    await writeFile(new URL('../public/art/' + name + '-still.webp', import.meta.url), bytes)
    console.log(name, bytes.length, 'bytes')
  }
} finally {
  await browser?.close()
  await server.close()
}
