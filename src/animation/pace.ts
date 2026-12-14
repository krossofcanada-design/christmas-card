// Native scroll distance per unit of artwork travel.
const distance = 2.2

// Fractions within each painted layer, in reading order.
const route: [string, number, number][] = [
  ['censer', 0.5, 0.8],
  ['trinity', 0.53, 0.55],
  ['gabriel', 0.56, 0.25],
  ['mary', 0.56, 0.24],
  ['visitation-mary', 0.55, 0.24],
  ['elizabeth', 0.47, 0.23],
  ['bethlehem-star', 0.5, 0.37],
  ['nativity-angel', 0.5, 0.45],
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
  // Center the final pool on the visible image, including on short screens.
  const finish = points.at(-1)
  if (finish?.name === 'nativity') {
    const icon = document.querySelector('.nativity')!.getBoundingClientRect()
    const top = Math.max(max, icon.top - origin)
    const bottom = Math.min(art.offsetHeight, icon.bottom - origin)
    if (bottom > top) finish.y = (top + bottom) / 2
  }
  // On tall phones the entire finale can be visible before the last scroll.
  for (let i = points.length - 2; i >= 0; i--) {
    points[i].at = Math.min(points[i].at, points[i + 1].at - gap)
  }
  const start = points.find(p => p.name === 'elizabeth')?.at ?? 0
  const end = points.find(p => p.name === 'nativity-angel')?.at ?? start
  const slower = (distance + 0.5) / 0.9
  const span = end - start

  function scrollFor(position: number) {
    const inside = Math.max(0, Math.min(position - start, span))
    return position * distance + inside * (slower - distance)
  }

  function offset(scroll: number) {
    const inside = Math.max(0, Math.min(scroll - start * distance, span * slower))
    return Math.min(max, Math.max(0, (scroll - inside) / distance + inside / slower))
  }
  return { points, scrollFor, offset, length: scrollFor(max) }
}

export function paceArtwork(art: HTMLElement) {
  const frame = art.parentElement!
  const track = frame.parentElement!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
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
    const rect = event.target.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > innerHeight) {
      const center = rect.top + rect.height / 2 - art.getBoundingClientRect().top
      window.scrollTo(0, path.scrollFor(center - innerHeight / 2))
    }
  }

  const observer = new ResizeObserver(measure)
  observer.observe(frame)
  observer.observe(art)
  measure()
  reduced.addEventListener('change', measure)
  window.addEventListener('scroll', sync, { passive: true })
  window.addEventListener('resize', measure)
  art.addEventListener('focusin', focus)
  return {
    reveal,
    destroy() {
      observer.disconnect()
      reduced.removeEventListener('change', measure)
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', measure)
      art.removeEventListener('focusin', focus)
      clear()
    },
  }
}
