import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText)

// These switches leave the original phone finale in place.
const smoothTouchMessages = true
const smoothDesktopMessages = true

export function setupReadingStops(story: HTMLElement, composition: HTMLElement) {
  const slots = Array.from(composition.querySelectorAll<HTMLElement>('.message-slot'))
  const wrappers = Array.from(story.querySelectorAll<HTMLElement>('.reading-stop'))
  const parents = [story, ...wrappers]
  const paragraphs = slots.map(slot => Array.from(slot.querySelectorAll('.scene-message > p')))
  const media = gsap.matchMedia()
  const touch = window.matchMedia('(pointer: coarse)')
  const phone = window.matchMedia('(max-width: 767px), (max-height: 500px)')
  const offsets = slots.map(() => ({ y: 0 }))

  function moves(index: number) {
    if (touch.matches && phone.matches && index === slots.length - 1) return true
    return touch.matches ? smoothTouchMessages : smoothDesktopMessages
  }

  function moveArtwork() {
    const y = offsets.reduce((sum, offset) => sum + offset.y, 0)
    composition.style.transform = y ? `translate3d(0, ${y}px, 0)` : ''
  }

  let stops: {
    start: number
    naturalStart: number
    distance: number
    reveal: number
    travel: number
  }[] = []

  function measureStops() {
    const viewport = document.documentElement.clientHeight
    const compositionBounds = composition.getBoundingClientRect()
    const storyTop = story.getBoundingClientRect().top + window.scrollY
    let space = 0
    const revealScale = touch.matches ? 0.5 : 1
    const finalLineHold = Math.min(viewport * 0.12, 96)
    const centers = slots.map(slot => {
      const bounds = slot.getBoundingClientRect()
      return storyTop + bounds.top - compositionBounds.top + bounds.height / 2
    })
    const starts = centers.map((center, index) =>
      Math.max(storyTop, center - viewport * (moves(index) ? 0.8 : 0.5))
    )
    let totalTravel = 0
    stops = slots.map((slot, index) => {
      const naturalStart = starts[index]
      const lines = slot.querySelectorAll('.message-line').length
      const reveal = Math.max(viewport * 1.8, lines * 216) * revealScale
      // The opening message can already be visible on tall phones. Keep every
      // message in view and finish moving before the next reading stop.
      const limit = starts[index + 1] ?? storyTop + compositionBounds.height - viewport
      const room = Math.min(limit, centers[index] - viewport * 0.25) - naturalStart
      const travel = moves(index) ? Math.max(0, Math.min(room, viewport * 0.55)) : 0
      const pin = moves(index) ? reveal : reveal + finalLineHold
      const distance = pin - travel
      const start = naturalStart + space
      // Earlier translations already move the artwork inside this sticky frame.
      wrappers[index].style.top = `${storyTop - naturalStart + totalTravel}px`
      parents[index].style.setProperty('--reading-space', `${pin}px`)
      totalTravel += travel
      space += distance
      return { start, naturalStart, distance, reveal, travel }
    })
    // Only the innermost frame clips the shared artwork, once for all stops.
    const frame = wrappers[wrappers.length - 1]
    frame.style.height = totalTravel ? `${compositionBounds.height - totalTravel}px` : ''
    frame.style.overflow = totalTravel ? 'clip' : ''
    story.dataset.readingStops = ''
  }

  media.add({ motion: '(prefers-reduced-motion: no-preference)', touch: touch.media, phone: phone.media }, context => {
    if (!context.conditions?.motion) return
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
          const moving = moves(index)
          const timeline = gsap.timeline({
            defaults: { ease: 'sine.inOut' },
            scrollTrigger: {
              start: () => stops[index].start,
              end: () => stops[index].start + stops[index].reveal,
              scrub: moving ? 0.16 : true,
              invalidateOnRefresh: moving,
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
          if (moving) {
            // Move one composited layer, never the sticky layout offset.
            timeline.fromTo(offsets[index], { y: 0 }, {
              y: () => -stops[index].travel,
              onUpdate: moveArtwork,
              ease: 'none',
              duration: timeline.duration() * 0.95,
            }, 0)
          }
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
      offsets.forEach(offset => { offset.y = 0 })
      moveArtwork()
      stops = []
      delete story.dataset.readingStops
      for (const parent of parents) parent.style.removeProperty('--reading-space')
      for (const wrapper of wrappers) {
        wrapper.style.removeProperty('top')
        wrapper.style.removeProperty('height')
        wrapper.style.removeProperty('overflow')
      }
    }
  })

  return {
    scrollToSection(section: HTMLElement) {
      ScrollTrigger.refresh()
      const sectionTop = story.getBoundingClientRect().top + window.scrollY
        + section.getBoundingClientRect().top - composition.getBoundingClientRect().top
      // A message can begin before its section reaches the top of a tall screen.
      const first = stops[slots.findIndex(slot => section.contains(slot))]
      const top = first ? Math.min(sectionTop, first.naturalStart) : sectionTop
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
