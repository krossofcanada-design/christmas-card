import { measurePath } from './pace'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function guideLight(move: (x: number, y: number) => void) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const art = document.querySelector('main')!
  let path: ReturnType<typeof measurePath>
  function render(trigger: ScrollTrigger) {
    if (motion.matches || !path || path.points.length < 2) return
    const { points } = path
    const scroll = path.offset(trigger.progress * path.length)
    const index = points.findIndex((point, i) => i > 0 && point.at >= scroll)
    if (index < 1) return
    const a = points[index - 1]
    const b = points[index]
    const t = (scroll - a.at) / Math.max(1, b.at - a.at)
    const ease = t * t * (3 - 2 * t)
    const x = a.x + (b.x - a.x) * ease
    const y = a.y + (b.y - a.y) * t - scroll
    move(x, gsap.utils.clamp(innerHeight * 0.08, innerHeight * 0.92, y))
  }
  const trigger = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onRefresh(self) {
      path = measurePath(art)
      render(self)
    },
    onUpdate: render,
  })
  const refresh = () => trigger.refresh()
  motion.addEventListener('change', refresh)
  return () => {
    motion.removeEventListener('change', refresh)
    trigger.kill()
  }
}
