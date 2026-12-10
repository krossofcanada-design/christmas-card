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
        '.cursor-light, .gilded-icon, .movie, .prayer, .gildable, .prayer-copy svg, .scroll-cue svg'
      )
    )
    let x = window.innerWidth * 0.69
    let y = window.innerHeight * 0.48
    let frame = 0
    let settleTimer = 0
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
        const tilt =
          flame.hidden || reducedMotion.matches
            ? 0
            : Math.max(-12, Math.min(12, (x - event.clientX) * 1.6))
        flame.style.translate = `calc(${event.clientX}px - var(--flame-tip-x)) calc(${event.clientY}px - var(--flame-tip-y))`
        flame.style.rotate = `${tilt}deg`
        flame.hidden = false
        clearTimeout(settleTimer)
        settleTimer = window.setTimeout(() => {
          flame.style.rotate = '0deg'
        }, 75)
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
