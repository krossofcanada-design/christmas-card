import { reducedMotion as reduced } from '../display'
// Native scroll distance per unit of artwork travel.
const distance = 3

// Fractions within each painted layer, in reading order.
const route: [string, number, number][] = [
  ['censer', 0.5, 0.8],
  ['trinity', 0.53, 0.55],
  ['annunciation-title', 0.5, 0.55],
  ['annunciation-verse', 0.5, 0.5],
  ['gabriel', 0.56, 0.25],
  ['mary', 0.56, 0.24],
  ['visitation-mary', 0.55, 0.24],
  ['visitation-title', 0.5, 0.55],
  ['elizabeth', 0.47, 0.23],
  ['visitation-verse', 0.5, 0.5],
  ['bethlehem-star', 0.5, 0.37],
  ['nativity-title', 0.5, 0.55],
  ['nativity-angel', 0.5, 0.45],
  ['nativity-verse', 0.5, 0.5],
  ['nativity', 0.5, 0.48],
]

type Point = { name: string; x: number; y: number; at: number }

export function measurePath(art: HTMLElement) {
  const max = Math.max(0, art.offsetHeight - art.parentElement!.clientHeight)
  const origin = art.getBoundingClientRect().top
  const line = Math.min(innerHeight * 0.46, innerWidth * 0.67)
  const gap = Math.min(line * 0.24, max / route.length)
  const points: Point[] = []
  for (const [name, u, v] of route) {
    const rect = document.querySelector('.' + name)?.getBoundingClientRect()
    if (!rect) continue
    const x = rect.left + rect.width * u
    const y = rect.top - origin + rect.height * v
    // The first two subjects overlap. Give each its own scroll position.
    const at = name === 'censer' ? 0 :
      Math.max((points.at(-1)?.at ?? 0) + gap, y - line)
    points.push({ name, x, y, at })
  }
  // Stay on the icon as the candle stand enters the viewport.
  const last = points.at(-1)
  if (last) {
    last.at = Math.min(last.at, max)
    if (last.at < max) points.push({ ...last, at: max })
  }
  // Rest 25 CSS pixels below the visible center of the Nativity icon.
  const finish = points.at(-1)
  if (finish?.name === 'nativity') {
    const icon = document.querySelector('.nativity')!.getBoundingClientRect()
    const top = Math.max(max, icon.top - origin)
    const bottom = Math.min(art.offsetHeight, icon.bottom - origin)
    if (bottom > top) finish.y = (top + bottom) / 2 + 25
  }
  // On tall phones the entire finale can be visible before the last scroll.
  for (let i = points.length - 2; i >= 0; i--) {
    points[i].at = Math.min(points[i].at, points[i + 1].at - gap)
  }

  function scrollFor(position: number) {
    return position * distance
  }

  function offset(scroll: number) {
    return Math.min(max, Math.max(0, scroll / distance))
  }
  return { points, scrollFor, offset, length: scrollFor(max) }
}

export function paceArtwork(art: HTMLElement) {
  const frame = art.parentElement!
  const track = frame.parentElement!
  let path: ReturnType<typeof measurePath>

  function sync() {
    if (reduced.matches || !path) return
    const offset = path.offset(window.scrollY)
    art.style.transform = `translate3d(0, ${-offset}px, 0)`
  }

  function clear() {
    track.style.removeProperty('height')
    art.style.removeProperty('transform')
  }

  function measure() {
    if (reduced.matches) return clear()
    const height = frame.clientHeight
    path = measurePath(art)
    track.style.height = `${height + path.length}px`
    sync()
  }

  function reveal(element: HTMLElement) {
    const top = element.getBoundingClientRect().top - art.getBoundingClientRect().top
    window.scrollTo(0, reduced.matches ? top : path.scrollFor(top))
  }

  function focus(event: FocusEvent) {
    if (reduced.matches || !(event.target instanceof HTMLElement)) return
    // Back to top controls its own scroll when it focuses the opening.
    if (event.target.id === 'indledning') return
    const rect = event.target.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > innerHeight) {
      const center = rect.top + rect.height / 2 - art.getBoundingClientRect().top
      window.scrollTo(0, path.scrollFor(center - innerHeight / 2))
    }
  }

  function changeMotion() {
    const position = reduced.matches ? path.offset(window.scrollY) : window.scrollY
    frame.classList.toggle('paced', !reduced.matches)
    measure()
    window.scrollTo(0, reduced.matches ? position : path.scrollFor(position))
    sync()
  }

  frame.classList.toggle('paced', !reduced.matches)
  const observer = new ResizeObserver(measure)
  observer.observe(frame)
  observer.observe(art)
  measure()
  reduced.addEventListener('change', changeMotion)
  window.addEventListener('scroll', sync, { passive: true })
  window.addEventListener('resize', measure)
  art.addEventListener('focusin', focus)
  return {
    reveal,
    destroy() {
      observer.disconnect()
      reduced.removeEventListener('change', changeMotion)
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', measure)
      art.removeEventListener('focusin', focus)
      clear()
    },
  }
}
