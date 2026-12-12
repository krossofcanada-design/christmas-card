import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText)

export function setupReadingStops(story: HTMLElement, composition: HTMLElement) {
  const slots = Array.from(composition.querySelectorAll<HTMLElement>('.message-slot'))
  const wordCounts = slots.map((slot) => (slot.textContent ?? '').trim().split(/\s+/).length)
  const media = gsap.matchMedia()
  let stops: { start: number; naturalStart: number; distance: number; reveal: number }[] = []

  function updateComposition() {
    // Cancel the scroll distance spent reading so the composition holds in place.
    const offset = stops.reduce((total, stop) => (
      total + gsap.utils.clamp(0, stop.distance, window.scrollY - stop.start)
    ), 0)
    composition.style.setProperty('--reading-offset', `${offset}px`)
  }

  function measureStops() {
    const viewport = document.documentElement.clientHeight
    const compositionTop = composition.getBoundingClientRect().top
    const storyTop = story.getBoundingClientRect().top + window.scrollY
    let space = 0
    stops = slots.map((slot, index) => {
      const bounds = slot.getBoundingClientRect()
      const center = storyTop + bounds.top - compositionTop + bounds.height / 2
      const naturalStart = Math.max(0, center - viewport / 2)
      const lines = slot.querySelectorAll('.message-line').length
      const reveal = Math.max(viewport * 0.4, lines * 48)
      const distance = reveal + Math.max(viewport * 0.65, wordCounts[index] * 24)
      const start = naturalStart + space
      space += distance
      return { start, naturalStart, distance, reveal }
    })
    story.style.setProperty('--reading-space', `${space}px`)
  }

  media.add('(prefers-reduced-motion: no-preference)', () => {
    let frame = 0
    function scheduleRefresh() {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        ScrollTrigger.refresh()
      })
    }

    measureStops()
    ScrollTrigger.addEventListener('refreshInit', measureStops)
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: updateComposition,
      onRefresh: updateComposition,
    })

    const splits = slots.map((slot, index) => SplitText.create(
      slot.querySelector('.scene-message')!,
      {
        type: 'lines',
        tag: 'span',
        linesClass: 'message-line',
        autoSplit: true,
        onSplit(split) {
          scheduleRefresh()
          const lineDuration = 1 / Math.max(1, split.lines.length)
          return gsap.fromTo(split.lines, { opacity: 0 }, {
            opacity: 1,
            duration: lineDuration,
            stagger: lineDuration,
            ease: 'sine.inOut',
            scrollTrigger: {
              start: () => stops[index].start,
              end: () => stops[index].start + stops[index].reveal,
              scrub: true,
            },
          })
        },
      },
    ))

    const observer = new ResizeObserver(scheduleRefresh)
    observer.observe(composition)
    for (const slot of slots) observer.observe(slot)
    ScrollTrigger.refresh()

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      ScrollTrigger.removeEventListener('refreshInit', measureStops)
      for (const split of splits) split.revert()
      stops = []
      story.style.removeProperty('--reading-space')
      composition.style.removeProperty('--reading-offset')
    }
  })

  return {
    scrollToSection(section: HTMLElement) {
      ScrollTrigger.refresh()
      const top = story.getBoundingClientRect().top + window.scrollY
        + section.getBoundingClientRect().top - composition.getBoundingClientRect().top
      const earlierSpace = stops.reduce((space, stop) => (
        stop.naturalStart < top ? space + stop.distance : space
      ), 0)
      window.scrollTo({ top: top + earlierSpace, behavior: 'instant' })
      ScrollTrigger.update()
    },
    destroy() {
      media.revert()
    },
  }
}
