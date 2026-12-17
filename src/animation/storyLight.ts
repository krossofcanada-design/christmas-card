import { reducedMotion as motion } from '../display'
import { measurePath } from './pace'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// On touchscreens, scrolling guides the light from one subject to the next.
// Candlelight.tsx supplies the move callback. We give it a target in screen
// pixels, and it handles moving the light toward that target.
export function guideLight(move: (x: number, y: number) => void) {
  // The ! tells TypeScript we expect <main> to be mounted by this point.
  const art = document.querySelector('main')!
  // ReturnType reuses the type of the object measurePath returns in pace.ts.
  let path: ReturnType<typeof measurePath>

  // Calculate the target from the current scroll position each time.
  // This also works in reverse when the reader scrolls back up.
  function render(trigger: ScrollTrigger) {
    // Skip automatic movement in Reduced Motion mode. We also need two
    // measured points to define a segment of the route.
    if (motion.matches || !path || path.points.length < 2) return
    const { points } = path

    // progress runs from 0 to 1 over the whole page. Multiplying by length
    // gives page pixels. offset converts those to pixels the artwork has
    // moved up (currently 300 pixels of page scroll move the art 100 pixels).
    const scroll = path.offset(trigger.progress * path.length)

    // Each point has an "at" value, the artwork offset when the light
    // should reach it. Find the first possible endpoint at or ahead of us.
    // Start at index 1 so there is always a preceding point.
    const index = points.findIndex((point, i) => i > 0 && point.at >= scroll)
    // findIndex returns -1 if no segment covers this position.
    if (index < 1) return

    // For example, a could be Gabriel and b could be Mary.
    const a = points[index - 1]
    const b = points[index]

    // t measures progress along just this segment. If a.at is 100, b.at
    // is 300 and scroll is 150, t is 50 / 200 = 0.25. Math.max keeps the
    // divisor at least one pixel so we never divide by zero.
    const t = (scroll - a.at) / Math.max(1, b.at - a.at)

    // This curve is called smoothstep. At t = 0.25 it gives about 0.16,
    // so the light has covered only 16% of the horizontal distance. It
    // starts gently, moves faster in the middle and slows near the end.
    const ease = t * t * (3 - 2 * t)
    const x = a.x + (b.x - a.x) * ease

    // Use t directly for vertical travel so it stays in step with scrolling.
    // The points are measured from the top of the artwork. Subtracting
    // scroll converts that height to a position in the visible window.
    const y = a.y + (b.y - a.y) * t - scroll

    // Keep the target between 8% and 92% of the window height so the
    // light’s centre stays away from the top and bottom edges.
    move(x, gsap.utils.clamp(innerHeight * 0.08, innerHeight * 0.92, y))
  }

  // Track the entire page, from the top to the maximum scroll position.
  const trigger = ScrollTrigger.create({
    start: 0,
    end: 'max',
    // Measure on setup and again after layout changes such as a resize.
    // Render right away because the reader may already be partway down.
    onRefresh(self) {
      path = measurePath(art)
      render(self)
    },
    // Reuse the measured points while scrolling.
    onUpdate: render,
  })

  // Changing Reduced Motion switches how the artwork scrolls, so ask
  // ScrollTrigger to measure again.
  const refresh = () => trigger.refresh()
  motion.addEventListener('change', refresh)

  // Candlelight.tsx calls this cleanup function when it stops the guide.
  // Remove both subscriptions so future scrolls cannot call an old guide.
  return () => {
    motion.removeEventListener('change', refresh)
    trigger.kill()
  }
}
