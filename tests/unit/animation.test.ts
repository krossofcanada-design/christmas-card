import { afterEach, expect, it, vi } from 'vitest'
import { flameFlicker } from '../../src/animation/flame'
import { publishLightPosition, trackLightPointer } from '../../src/animation/lightPointer'
import { measurePath } from '../../src/animation/pace'

afterEach(() => { vi.unstubAllGlobals() })

it('keeps flicker bounded and varying', () => {
  const samples = Array.from({ length: 600 }, (_, i) => flameFlicker(i / 60))
  expect(Math.max(...samples)).toBeLessThanOrEqual(1)
  expect(Math.min(...samples)).toBeGreaterThanOrEqual(-1)
  expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(1.5)
})

it('maps scroll to artwork in both directions and clamps overscroll', () => {
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 800)
  vi.stubGlobal('document', { querySelector: () => null })
  const path = measurePath({
    offsetHeight: 2000, parentElement: { clientHeight: 800 },
    getBoundingClientRect: () => ({ top: 0 }),
  } as HTMLElement)
  expect(path.length).toBe(3600)
  expect(path.offset(-20)).toBe(0)
  expect(path.offset(4000)).toBe(1200)
  expect(path.offset(path.scrollFor(153))).toBe(153)
})

it('updates both scenes once per published position and cleans up independently', () => {
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('innerWidth', 100)
  vi.stubGlobal('innerHeight', 100)
  const light = Object.assign(new EventTarget(), { matches: true })
  const wakeCenser = vi.fn()
  const wakeStand = vi.fn()
  const censer = trackLightPointer(wakeCenser, light)
  const stand = trackLightPointer(wakeStand, light)

  for (const type of ['pointermove', 'pointerdown']) {
    window.dispatchEvent(Object.assign(new Event(type), { pointerType: 'mouse', clientX: 7, clientY: 8 }))
  }
  publishLightPosition(0, 72)
  expect([censer.x, censer.y, stand.x, stand.y]).toEqual([0, 72, 0, 72])
  expect(wakeCenser).toHaveBeenCalledTimes(1)
  expect(wakeStand).toHaveBeenCalledTimes(1)

  censer.destroy()
  light.matches = false
  light.dispatchEvent(new Event('change'))
  publishLightPosition(81, 12)
  expect([stand.x, stand.y]).toEqual([69, 48])
  expect(wakeStand).toHaveBeenCalledTimes(2)

  light.matches = true
  light.dispatchEvent(new Event('change'))
  publishLightPosition(81, 12)
  expect([stand.x, stand.y]).toEqual([81, 12])
  expect(wakeCenser).toHaveBeenCalledTimes(1)
  stand.destroy()
})
