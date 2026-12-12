import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText)

export function setupReadingStops(story: HTMLElement, composition: HTMLElement) {
  const slots = Array.from(composition.querySelectorAll<HTMLElement>('.message-slot'))
  const wrappers = Array.from(story.querySelectorAll<HTMLElement>('.reading-stop'))
  const wordCounts = slots.map((slot) => (slot.textContent ?? '').trim().split(/\s+/).length)
  const media = gsap.matchMedia()
  let stops: { start: number; naturalStart: number; distance: number; reveal: number }[] = []

  function measureStops() {
    const viewport = document.documentElement.clientHeight
    const compositionBounds = composition.getBoundingClientRect()
    const storyTop = story.getBoundingClientRect().top + window.scrollY
    let space = 0
    stops = slots.map((slot, index) => {
      const bounds = slot.getBoundingClientRect()
      const center = storyTop + bounds.top - compositionBounds.top + bounds.height / 2
      const naturalStart = Math.max(storyTop, center - viewport / 2)
      const lines = slot.querySelectorAll('.message-line').length
      const reveal = Math.max(viewport * 0.4, lines * 48)
      const distance = reveal + Math.max(viewport * 0.65, wordCounts[index] * 24)
      const start = naturalStart + space
      space += distance
      return { start, naturalStart, distance, reveal }
    })
    story.style.setProperty('--composition-height', `${compositionBounds.height}px`)
    story.style.setProperty('--remaining-reading-space', `${space}px`)
    // Each sticky wrapper is one reading interval shorter than its parent.
    // The parent's bottom edge releases that stop without a scroll callback.
    for (const [index, stop] of stops.entries()) {
      space -= stop.distance
      wrappers[index].style.setProperty('--remaining-reading-space', `${space}px`)
      wrappers[index].style.setProperty('--reading-top', `${storyTop - stop.naturalStart}px`)
    }
    story.dataset.readingStops = ''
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
          return gsap.fromTo(split.lines, { opacity: 0, y: '0.3em' }, {
            opacity: 1,
            y: 0,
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
      delete story.dataset.readingStops
      story.style.removeProperty('--composition-height')
      story.style.removeProperty('--remaining-reading-space')
      for (const wrapper of wrappers) {
        wrapper.style.removeProperty('--remaining-reading-space')
        wrapper.style.removeProperty('--reading-top')
      }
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
