import { createFlamePainter, flameFrame } from './flame'

const { baseX, baseY } = flameFrame
const displayScale = 2

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function createCursorFlame(canvas: HTMLCanvasElement) {
  const drawFlame = createFlamePainter(canvas)
  if (!drawFlame) return
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let previousFrame = 0
  let lastMove = 0
  let bend = 0
  let stretch = 0
  let swell = 0
  let impulseX = 0
  let impulseY = 0
  let gust = 0

  const paint = (now: number) => {
    frame = 0
    const still = reducedMotion.matches
    const delta = previousFrame ? Math.min(50, now - previousFrame) : 16
    previousFrame = now
    const time = still ? 0 : now / 1000
    const response = 1 - Math.exp(-delta / 72)
    const decay = Math.exp(-Math.max(0, now - lastMove) / 95)
    bend = still ? 0 : bend + (impulseX * decay - bend) * response
    stretch = still ? 0 : stretch + (impulseY * decay - stretch) * response
    const gustTarget = gust * Math.exp(-Math.max(0, now - lastMove) / 110)
    const gustResponse = 1 - Math.exp(-delta / (gustTarget > swell ? 35 : 105))
    swell = still ? 0 : swell + (gustTarget - swell) * gustResponse
    drawFlame(time, bend, stretch, swell)
    if (!still) frame = requestAnimationFrame(paint)
  }

  function move(x: number, y: number, dx: number, dy: number, elapsed: number) {
    canvas.style.transform = `translate3d(${x - baseX * displayScale}px, ${y - baseY * displayScale}px, 0) scale(${displayScale})`
    const wasHidden = canvas.hidden
    canvas.hidden = false
    if (elapsed > 0) {
      impulseX = clamp(-dx / elapsed * 16, -24, 24)
      impulseY = clamp(dy / elapsed * 8, -11, 13)
      gust = smoothstep(0.45, 2.15, Math.hypot(dx, dy) / elapsed)
      lastMove = performance.now()
    }
    if (!frame && (!reducedMotion.matches || wasHidden)) paint(performance.now())
  }

  function hide() {
    canvas.hidden = true
    cancelAnimationFrame(frame)
    frame = previousFrame = 0
    bend = stretch = swell = impulseX = impulseY = gust = 0
  }

  function motionChange() {
    if (canvas.hidden) return
    cancelAnimationFrame(frame)
    previousFrame = 0
    paint(performance.now())
  }

  reducedMotion.addEventListener('change', motionChange)
  return {
    move,
    hide,
    dispose() {
      hide()
      reducedMotion.removeEventListener('change', motionChange)
    },
  }
}
