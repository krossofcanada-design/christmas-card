const directions = new Map([
  ['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]],
  ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]],
])

function center(element: Element) {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

// Favor close wicks along the requested axis, even in staggered rows.
export function nearestWick(x: number, y: number, dx = 0, dy = 0, limit = Infinity) {
  const skipOrigin = limit === Infinity
  let best: HTMLButtonElement | undefined
  for (const wick of document.querySelectorAll<HTMLButtonElement>('.candle-wick')) {
    const point = center(wick)
    const a = point.x - x
    const b = point.y - y
    if (a === 0 && b === 0 && skipOrigin) continue
    if ((dx || dy) && a * dx + b * dy <= 1) continue
    const score = Math.hypot(a, b) + 2 * Math.abs(a * dy - b * dx)
    if (score < limit) {
      best = wick
      limit = score
    }
  }
  return best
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
    if (active.matches('.candle-wick')) {
      const point = center(active)
      x = point.x
      y = point.y
    } else {
      x = Math.max(10, Math.min(innerWidth - 10, x))
      y = Math.max(20, Math.min(innerHeight - 10, y))
    }
    move(x, y)
  }

  function followViewport() {
    cancelHover()
    // Once the selected wick leaves view, keep steering from the viewport edge.
    if (active?.matches('.candle-wick')) {
      const { y: wickY } = center(active)
      const control = document.querySelector<HTMLElement>('.keyboard-flame')
      if ((wickY < 0 || wickY > innerHeight) && control?.getClientRects().length) {
        control.focus({ preventScroll: true })
        return
      }
    }
    position()
  }

  function stop() {
    cancelHover()
    if (active) hide()
    active = undefined
  }

  document.addEventListener('focusin', event => {
    const el = event.target
    if (!(el instanceof HTMLElement) || !el.matches('.keyboard-flame, .candle-wick')) return
    if (!el.matches(':focus-visible')) return
    firstTab = false
    if (el.matches('.keyboard-flame') && event.relatedTarget instanceof Element &&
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
    // Native Tab order may start at the last click or a previously blurred wick.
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
    if (!(el instanceof HTMLElement) || !el.matches('.keyboard-flame, .candle-wick')) return
    if (event.shiftKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      window.scrollBy(0, event.key === 'ArrowDown' ? 60 : -60)
      return
    }
    if (event.shiftKey) return
    if (event.key === 'Escape') {
      const control = document.querySelector<HTMLElement>('.keyboard-flame')
      if (el.matches('.candle-wick') && control?.getClientRects().length) {
        control.focus({ preventScroll: true })
      } else {
        el.blur()
      }
      return
    }
    const direction = directions.get(event.key)
    if (!direction) return
    event.preventDefault()
    active = el
    const [dx, dy] = direction
    if (el.matches('.candle-wick')) {
      const point = center(el)
      nearestWick(point.x, point.y, dx, dy)?.focus()
    } else {
      // Native key repeat keeps movement in sync with keyboard preferences.
      x += dx * 16
      y += dy * 16
      if (dy && (y < 20 || y > innerHeight - 20)) window.scrollBy(0, dy * 48)
      position()
      hover(nearestWick(x, y, 0, 0, 14))
    }
  }, options)
  window.addEventListener('scroll', followViewport, options)
  window.addEventListener('resize', followViewport, options)
  function pointerInput() {
    firstTab = true
    stop()
  }
  window.addEventListener('wheel', () => { firstTab = true }, options)
  window.addEventListener('pointerdown', pointerInput, options)
  window.addEventListener('pointermove', event => {
    pointerInput()
    if (event.pointerType === 'mouse' && !event.buttons &&
        event.target instanceof HTMLButtonElement && event.target.matches('.candle-wick')) {
      hover(event.target)
    }
  }, options)
  window.addEventListener('blur', cancelHover, options)
  document.documentElement.addEventListener('pointerleave', cancelHover, options)
  return () => {
    cancelHover()
    listeners.abort()
  }
}
