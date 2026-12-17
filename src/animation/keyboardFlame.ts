const directions = new Map([
  ['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]],
  ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]],
])

const navigationKeys = new Set([
  ...directions.keys(), 'Tab', 'PageUp', 'PageDown', 'Home', 'End', 'Enter', 'Escape', ' ',
])

function nearbyWick(x: number, y: number) {
  let nearest: HTMLButtonElement | undefined
  let radius = 14
  for (const wick of document.querySelectorAll<HTMLButtonElement>('.candle-wick')) {
    const rect = wick.getBoundingClientRect()
    const distance = Math.hypot(rect.left + rect.width / 2 - x, rect.top + rect.height / 2 - y)
    if (distance < radius) {
      nearest = wick
      radius = distance
    }
  }
  return nearest
}

export function setupKeyboardFlame(
  move: (x: number, y: number) => void,
  hide: () => void,
) {
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  let x = innerWidth * 0.69
  let y = innerHeight * 0.48
  let active: HTMLElement | undefined
  const root = document.documentElement
  // Scrolling with a key shows hints without consuming the first Tab.
  let firstTab = true

  let hoverTimer: number | undefined

  function cancelHover() {
    window.clearTimeout(hoverTimer)
  }

  // Only deliberate movement starts a hover. Scrolling past a wick never lights it.
  function hover(wick?: HTMLButtonElement) {
    cancelHover()
    if (!wick) return
    hoverTimer = window.setTimeout(() => {
      if (wick.isConnected && wick !== document.activeElement) wick.click()
    }, 300)
  }

  function position() {
    if (!active) return
    x = Math.max(10, Math.min(innerWidth - 10, x))
    y = Math.max(20, Math.min(innerHeight - 10, y))
    move(x, y)
  }

  function followViewport() {
    cancelHover()
    position()
  }

  function stop() {
    cancelHover()
    if (active) hide()
    active = undefined
  }

  document.addEventListener('focusin', event => {
    const el = event.target
    if (!(el instanceof HTMLElement) || !el.matches('.keyboard-flame')) return
    if (!el.matches(':focus-visible')) return
    firstTab = false
    if (event.relatedTarget instanceof Element &&
        event.relatedTarget.matches('.back-to-top')) {
      x = innerWidth * 0.69
      y = innerHeight * 0.48
    }
    active = el
    position()
  }, options)
  document.addEventListener('focusout', stop, options)
  document.addEventListener('keydown', event => {
    const el = event.target
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (!navigationKeys.has(event.key)) return
    root.toggleAttribute('data-keyboard', true)
    // Native Tab order may start at the last click or a previously blurred control.
    if (event.key === 'Tab' && !event.shiftKey && (firstTab || el === document.body)) {
      const control = document.querySelector<HTMLElement>('.keyboard-flame')
      if (control?.getClientRects().length) {
        event.preventDefault()
        firstTab = false
        control.focus({ preventScroll: true })
        // Pointer movement can suspend the flame without moving DOM focus.
        if (active !== control) {
          active = control
          position()
        }
      }
      return
    }
    if (!(el instanceof HTMLElement) || !el.matches('.keyboard-flame')) return
    if (event.shiftKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      window.scrollBy(0, event.key === 'ArrowDown' ? 60 : -60)
      return
    }
    if (event.shiftKey) return
    if (event.key === 'Escape') {
      el.blur()
      return
    }
    const direction = directions.get(event.key)
    if (!direction) return
    event.preventDefault()
    active = el
    const [dx, dy] = direction
    // Native key repeat keeps movement in sync with keyboard preferences.
    x += dx * 16
    y += dy * 16
    if (dy && (y < 20 || y > innerHeight - 20)) window.scrollBy(0, dy * 48)
    position()
    hover(nearbyWick(x, y))
  }, options)
  window.addEventListener('scroll', followViewport, options)
  window.addEventListener('resize', followViewport, options)
  function pointerInput(event: PointerEvent | WheelEvent) {
    firstTab = true
    root.removeAttribute('data-keyboard')
    // A trackpad scroll can move the artwork beneath a stationary flame.
    if (event.type === 'wheel') return
    stop()
    if (event.type === 'pointermove' && 'pointerType' in event &&
        event.pointerType === 'mouse' && !event.buttons &&
        event.target instanceof HTMLButtonElement && event.target.matches('.candle-wick')) {
      hover(event.target)
    }
  }
  window.addEventListener('wheel', pointerInput, { ...options, passive: true })
  window.addEventListener('pointerdown', pointerInput, options)
  window.addEventListener('pointermove', pointerInput, options)
  window.addEventListener('blur', cancelHover, options)
  document.documentElement.addEventListener('pointerleave', cancelHover, options)
  return () => {
    cancelHover()
    listeners.abort()
  }
}
