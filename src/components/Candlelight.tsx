import { publishLightPosition } from '../animation/lightPointer'
import { setupKeyboardFlame } from '../animation/keyboardFlame'
import { reducedMotion as reduced } from '../display'
import { useEffect, useRef } from 'react'
import { createCursorFlame } from '../animation/cursorFlame'
import { guideLight } from '../animation/storyLight'

function setupTouchLight(light: HTMLElement) {
  const icons = Array.from(document.querySelectorAll<HTMLElement>('.gilded-icon, .censer, .candles, .gildable'))
  let initial = true
  let x = 0.5
  let y = 0.48
  let targetX = x
  let targetY = y
  let frame = 0
  let previous = 0
  let active: number | undefined
  let hold: number | undefined

  function update() {
    if (frame) return
    previous = performance.now()
    frame = requestAnimationFrame(draw)
  }

  function draw(now: number) {
    frame = 0
    const bounds = icons.map(icon => icon.getBoundingClientRect())
    const delta = Math.min(40, Math.max(0, now - previous))
    previous = now
    const ease = reduced.matches ? 1 : 1 - Math.exp(-delta / 145)
    x += (targetX - x) * ease
    y += (targetY - y) * ease

    // Read geometry before writing styles. Only repaint gilding near the light.
    const px = x * innerWidth
    const py = y * innerHeight
    light.style.setProperty('--lx', px.toFixed(1) + 'px')
    light.style.setProperty('--ly', py.toFixed(1) + 'px')
    publishLightPosition(px, py)
    bounds.forEach((rect, i) => {
      const surface = icons[i]
      const style = surface.style
      if (rect.bottom >= 0 && rect.top <= innerHeight && rect.width) {
        const dx = rect.left + rect.width / 2 - px
        const dy = rect.top + rect.height / 2 - py
        // The stand and censer already amplify their shadow offsets in CSS.
        const reach = surface.classList.contains('gilded-icon') ? 9 : 3
        const scale = reach / Math.max(110, Math.hypot(dx, dy))
        style.setProperty('--sx', (dx * scale).toFixed(1) + 'px')
        style.setProperty('--sy', (dy * scale).toFixed(1) + 'px')
      }
      if (rect.right < px - 130 || rect.left > px + 130 ||
          rect.bottom < py - 130 || rect.top > py + 130) {
        if (style.getPropertyValue('--lx')) {
          style.removeProperty('--lx')
          style.removeProperty('--ly')
        }
        return
      }
      style.setProperty('--lx', Math.round(px - rect.left) + 'px')
      style.setProperty('--ly', Math.round(py - rect.top) + 'px')
    })
    if (Math.hypot(targetX - x, targetY - y) > 0.0005) frame = requestAnimationFrame(draw)
  }

  function follow(event: PointerEvent) {
    targetX = event.clientX / innerWidth
    targetY = event.clientY / innerHeight
    update()
  }

  function cancel() {
    window.clearTimeout(hold)
    hold = undefined
    active = undefined
  }

  function start(event: PointerEvent) {
    cancel()
    if (!event.isPrimary) return
    // Lighting a wick should not move the entire pool of light.
    if (event.target instanceof Element && event.target.closest('.candle-wick, .display')) return
    active = event.pointerId
    // Native scrolling cancels the pointer. Wait briefly before moving the light.
    hold = window.setTimeout(() => {
      hold = undefined
      follow(event)
    }, 220)
  }

  function move(event: PointerEvent) {
    if (active === event.pointerId && hold === undefined) follow(event)
  }

  function end(event: PointerEvent) {
    if (active !== event.pointerId) return
    follow(event)
    cancel()
  }

  function reset() {
    initial = true
    cancel()
    cancelAnimationFrame(frame)
    frame = 0
    for (const surface of [light, ...icons]) {
      surface.style.removeProperty('--lx')
      surface.style.removeProperty('--ly')
      surface.style.removeProperty('--sx')
      surface.style.removeProperty('--sy')
    }
    update()
  }

  const listeners = new AbortController()
  const options = { passive: true, signal: listeners.signal }
  window.addEventListener('pointerdown', start, options)
  window.addEventListener('pointermove', move, options)
  window.addEventListener('pointerup', end, options)
  window.addEventListener('pointercancel', cancel, options)
  const stopGuide = guideLight((px, py) => {
    cancel()
    targetX = px / innerWidth
    targetY = py / innerHeight
    if (initial) {
      x = targetX
      y = targetY
      initial = false
    }
    update()
  })
  // Only claim single-finger drags after a deliberate hold. Swipes still scroll.
  window.addEventListener('touchmove', event => {
    if (active !== undefined && hold === undefined && event.touches.length === 1 && event.cancelable) {
      event.preventDefault()
    }
  }, { passive: false, signal: listeners.signal })
  window.addEventListener('resize', update, options)
  window.addEventListener('scroll', () => { if (reduced.matches) update() }, options)
  reduced.addEventListener('change', reset, options)
  update()
  return () => {
    stopGuide()
    listeners.abort()
    cancel()
    cancelAnimationFrame(frame)
  }
}

// Position the light and cast each foreground shadow away from it.
export default function Candlelight({ enabled }: { enabled: boolean }) {
  const dimmer = useRef<HTMLDivElement>(null)
  const flameCursor = useRef<HTMLCanvasElement>(null)

  // Keep the input mode across Candlelight setting changes.
  useEffect(() => () => document.documentElement.removeAttribute('data-keyboard'), [])

  useEffect(() => {
    if (enabled && matchMedia('(pointer: coarse)').matches && dimmer.current) {
      return setupTouchLight(dimmer.current)
    }
  }, [enabled])

  useEffect(() => {
    const canvas = flameCursor.current
    if (!canvas || !enabled || matchMedia('(pointer: coarse)').matches) {
      return setupKeyboardFlame(() => {}, () => {})
    }
    const flame = createCursorFlame(canvas)
    const stopKeyboard = setupKeyboardFlame((nextX, nextY) => {
      flame?.move(nextX, nextY, nextX - x, nextY - y, 0)
      track(nextX, nextY)
    }, hideFlame)
    const surfaces = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.cursor-light, .mosaic, .gilded-icon, .censer, .candles, .gildable'
      )
    )
    let x = window.innerWidth * 0.69
    let y = window.innerHeight * 0.48
    let frame = 0
    let lastPointerTime = 0
    let hasMoved = false
    function draw() {
      frame = 0
      const lightX = hasMoved ? x : innerWidth * 0.69
      const lightY = hasMoved ? y : innerHeight * 0.48
      publishLightPosition(lightX, lightY)
      const bounds = surfaces.map((surface) => surface.getBoundingClientRect())
      for (const [index, surface] of surfaces.entries()) {
        const rect = bounds[index]
        if (rect.bottom < 0 || rect.top > innerHeight || rect.width === 0)
          continue
        const localX = lightX - rect.left
        const localY = lightY - rect.top
        const dx = rect.width / 2 - localX
        const dy = rect.height / 2 - localY
        const distance = Math.hypot(dx, dy)
        const shadowScale = 16 / Math.max(140, distance)
        surface.style.setProperty('--lx', localX + 'px')
        surface.style.setProperty('--ly', localY + 'px')
        surface.style.setProperty('--sx', (dx * shadowScale).toFixed(2) + 'px')
        surface.style.setProperty('--sy', (dy * shadowScale).toFixed(2) + 'px')
      }
    }
    function update() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function track(clientX: number, clientY: number) {
      x = clientX
      y = clientY
      hasMoved = true
      update()
    }
    const pointer = (event: PointerEvent) => {
      const target = event.target
      const showFlame =
        event.pointerType === 'mouse' &&
        flame &&
        !(
          target instanceof Element &&
          target.closest('button:not(.candle-wick), a[href], input, select, textarea, [contenteditable]')
        )
      if (showFlame) {
        const elapsed = canvas.hidden ? 0 : Math.max(4, event.timeStamp - lastPointerTime)
        flame.move(event.clientX, event.clientY, event.clientX - x, event.clientY - y, elapsed)
        lastPointerTime = event.timeStamp
      } else {
        hideFlame()
      }
      track(event.clientX, event.clientY)
    }
    function hideFlame() {
      flame?.hide()
    }
    function touch(event: TouchEvent) {
      const finger = event.touches[0]
      if (finger) track(finger.clientX, finger.clientY)
    }
    const passive = { passive: true }
    update()
    window.addEventListener('pointermove', pointer, passive)
    window.addEventListener('pointerdown', pointer, passive)
    document.documentElement.addEventListener('pointerleave', hideFlame)
    window.addEventListener('blur', hideFlame)
    window.addEventListener('touchmove', touch, passive)
    window.addEventListener('scroll', update, passive)
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      stopKeyboard()
      flame?.dispose()
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('pointerdown', pointer)
      document.documentElement.removeEventListener('pointerleave', hideFlame)
      window.removeEventListener('blur', hideFlame)
      window.removeEventListener('touchmove', touch)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [enabled])
  return (
    <>
      <div
        ref={dimmer}
        className="cursor-light cursor-light--dimmed"
        aria-hidden="true"
      />
      <canvas
        ref={flameCursor}
        className="flame-cursor"
        aria-hidden="true"
        hidden
      />
    </>
  )
}
