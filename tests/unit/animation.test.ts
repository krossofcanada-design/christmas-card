import { afterEach, expect, it, vi } from 'vitest'
import { flameFlicker } from '../../src/animation/flame'
import { trackLightPointer } from '../../src/animation/lightPointer'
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

it('filters touch input, accepts guided light and removes listeners', () => {
  vi.stubGlobal('window', new EventTarget())
  const wake = vi.fn()
  const coarse = { matches: false }
  const point = trackLightPointer(wake, coarse as MediaQueryList)
  function send(pointerType: string) {
    window.dispatchEvent(Object.assign(new Event('pointermove'), { pointerType, clientX: 0, clientY: 72 }))
  }
  send('touch')
  expect(wake).not.toHaveBeenCalled()
  send('mouse')
  expect([point.x, point.y]).toEqual([0, 72])
  coarse.matches = true
  send('mouse')
  expect(wake).toHaveBeenCalledTimes(1)
  const light = new CustomEvent('candlelightmove', { detail: { x: 81, y: 12 } })
  window.dispatchEvent(light)
  expect([point.x, point.y]).toEqual([81, 12])
  point.destroy()
  window.dispatchEvent(light)
  expect(wake).toHaveBeenCalledTimes(2)
})
