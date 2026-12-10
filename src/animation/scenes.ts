import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SceneInfo } from '../content/scenes'

gsap.registerPlugin(ScrollTrigger)

export function setupScene(section: HTMLElement, id: SceneInfo['id']) {
  const media = gsap.matchMedia()
  media.add(
    '(prefers-reduced-motion: no-preference)',
    () => {
      const stage = section.querySelector<HTMLElement>('.stage')!
      const timeline = gsap.timeline({
        defaults: { ease: 'power1.inOut' },
        scrollTrigger: {
          trigger: section,
          pin: stage,
          pinSpacing: false,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
        },
      })
      const layer = (selector: string) =>
        section.querySelector<HTMLElement>(selector)!
      const from = (selector: string, vars: gsap.TweenVars, at = 0) =>
        timeline.from(layer(selector), { duration: 0.42, ...vars }, at)
      if (id === 'bebudelsen') {
        from('.gabriel', { opacity: 0, xPercent: -12 })
        from('.mary', { opacity: 0, xPercent: 12 })
        from('.tree', { opacity: 0, yPercent: -12 }, 0.03)
      } else if (id === 'besoegelsen') {
        from('.visitation-mary', { opacity: 0, xPercent: -12 })
        from('.elizabeth', { opacity: 0, xPercent: 12 })
      } else {
        from('.bethlehem-star', { opacity: 0, yPercent: 12, duration: 0.53 })
        from(
          '.nativity-angel',
          { opacity: 0, xPercent: 10, yPercent: -12, duration: 0.62 },
          0.04
        )
        from('.candles', { opacity: 0, yPercent: -12, duration: 0.34 }, 0.43)
      }
      const last = id === 'foedslen'
      timeline.fromTo(
        layer('.message-slot'),
        { opacity: 0 },
        { opacity: 1, duration: last ? 0.22 : 0.14 },
        last ? 0.78 : 0.45
      )
      if (!last) {
        timeline.to(
          layer('.message-slot'),
          { opacity: 0, duration: 0.12 },
          0.88
        )
      }
    },
    section
  )
  return () => media.revert()
}
