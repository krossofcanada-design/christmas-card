import { useEffect, useRef } from 'react'

// Position the light and cast each foreground shadow away from it.
export default function Candlelight({ dimmed }: { dimmed: boolean }) {
  const flameCursor = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const image = flameCursor.current
    if (!image) return
    const flame: HTMLImageElement = image
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const surfaces = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.cursor-light, .gilded-icon, .censer, .candles, .prayer, .gildable, .prayer-copy svg, .scroll-cue svg'
      )
    )
    let x = window.innerWidth * 0.69
    let y = window.innerHeight * 0.48
    let frame = 0
    let settleTimer = 0
    let lastPointerTime = 0
    let hasMoved = false
    function draw() {
      frame = 0
      const lightX = hasMoved ? x : innerWidth * 0.69
      const lightY = hasMoved ? y : innerHeight * 0.48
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
    function pointer(event: PointerEvent) {
      const target = event.target
      const showFlame =
        event.pointerType === 'mouse' &&
        flame.naturalWidth > 0 &&
        !(
          target instanceof Element &&
          target.closest('button, a[href], input, select, textarea, [contenteditable]')
        )
      if (showFlame) {
        const elapsed = Math.max(4, Math.min(24, event.timeStamp - lastPointerTime))
        const moving = !flame.hidden && !reducedMotion.matches
        const horizontalSpeed = moving ? (event.clientX - x) / elapsed : 0
        const verticalSpeed = moving ? (event.clientY - y) / elapsed : 0
        const tilt = Math.max(-24, Math.min(24, -horizontalSpeed * 24))
        const stretch = Math.max(0.9, Math.min(1.14, 1 + verticalSpeed * 0.16))
        lastPointerTime = event.timeStamp
        flame.classList.remove('is-settling')
        flame.style.translate = `calc(${event.clientX}px - var(--flame-base-x)) calc(${event.clientY}px - var(--flame-base-y))`
        flame.style.rotate = `${tilt}deg`
        flame.style.scale = `1 ${stretch}`
        flame.hidden = false
        clearTimeout(settleTimer)
        if (tilt || stretch !== 1) {
          settleTimer = window.setTimeout(() => {
            flame.classList.add('is-settling')
            flame.style.rotate = '0deg'
            flame.style.scale = '1'
          }, 45)
        }
      } else {
        hideFlame()
      }
      track(event.clientX, event.clientY)
    }
    function hideFlame() {
      flame.hidden = true
      clearTimeout(settleTimer)
    }
    function touch(event: TouchEvent) {
      const finger = event.touches[0]
      if (finger) track(finger.clientX, finger.clientY)
    }
    const passive = { passive: true }
    draw()
    window.addEventListener('pointermove', pointer, passive)
    window.addEventListener('pointerdown', pointer, passive)
    document.documentElement.addEventListener('pointerleave', hideFlame)
    window.addEventListener('blur', hideFlame)
    window.addEventListener('touchmove', touch, passive)
    window.addEventListener('scroll', update, passive)
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      hideFlame()
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('pointerdown', pointer)
      document.documentElement.removeEventListener('pointerleave', hideFlame)
      window.removeEventListener('blur', hideFlame)
      window.removeEventListener('touchmove', touch)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return (
    <>
      <div
        className={dimmed ? 'cursor-light cursor-light--dimmed' : 'cursor-light'}
        aria-hidden="true"
      />
      <img
        ref={flameCursor}
        className="flame-cursor"
        src="/art/flame-cursor.png"
        alt=""
        hidden
      />
    </>
  )
}
