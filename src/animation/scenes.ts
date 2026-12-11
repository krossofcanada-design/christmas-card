import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function setupScene(section: HTMLElement) {
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const slot = section.querySelector<HTMLElement>('.message-slot')!
    const message = slot.querySelector<HTMLElement>('.scene-message')!

    gsap.fromTo(message, { opacity: 0, y: 12 }, {
      opacity: 1,
      y: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: slot,
        start: 'top 84%',
        end: 'top 45%',
        scrub: true,
      },
    })
  }, section)

  return () => media.revert()
}
