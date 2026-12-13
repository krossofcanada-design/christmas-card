import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText)

export function setupReadingStops(story: HTMLElement, composition: HTMLElement) {
  const slots = Array.from(composition.querySelectorAll<HTMLElement>('.message-slot'))
  const wrappers = Array.from(story.querySelectorAll<HTMLElement>('.reading-stop'))
  const parents = [story, ...wrappers]
  const paragraphs = slots.map(slot => Array.from(slot.querySelectorAll('.scene-message > p')))
  const wordCounts = paragraphs.map(parts =>
    parts.map(part => part.textContent).join(' ').trim().split(/\s+/).length
  )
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
      const reveal = Math.max(viewport * 1.8, lines * 216)
      const distance = reveal + Math.max(viewport * 0.65, wordCounts[index] * 24)
      const start = naturalStart + space
      space += distance
      return { start, naturalStart, distance, reveal }
    })
    // Keep the reading intervals in normal flow so the wrapper heights follow the artwork.
    for (const [index, stop] of stops.entries()) {
      parents[index].style.setProperty('--reading-space', `${stop.distance}px`)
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
      paragraphs[index],
      {
        type: 'lines',
        tag: 'span',
        linesClass: 'message-line',
        autoSplit: true,
        onSplit(split) {
          scheduleRefresh()
          const timeline = gsap.timeline({
            defaults: { ease: 'sine.inOut' },
            scrollTrigger: {
              start: () => stops[index].start,
              end: () => stops[index].start + stops[index].reveal,
              scrub: true,
            },
          })

          // The slot clips a three-row message. Move all its lines together.
          const message = slot.querySelector('.scene-message')!
          const row = 100 / 3
          timeline.set(message, { yPercent: row }, 0)
          split.lines.forEach((line, i, lines) => {
            const full = i >= 3
            if (i > 0) {
              const offset = full ? 2 - i : 1 - i / 2
              timeline.to(message, { yPercent: offset * row, duration: 1 }, i)
            }
            if (full) {
              timeline.to(lines[i - 3], { opacity: 0, duration: 0.5 }, i)
            }
            timeline.fromTo(line, { opacity: 0 }, {
              opacity: 1,
              duration: full ? 0.5 : 1,
            }, full ? i + 0.5 : i)
          })
          return timeline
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
      for (const parent of parents) parent.style.removeProperty('--reading-space')
      for (const wrapper of wrappers) {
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
