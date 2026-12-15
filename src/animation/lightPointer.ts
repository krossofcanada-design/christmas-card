// Both 3D scenes follow the same light but wake and unmount independently.
export function trackLightPointer(
  wake: () => void,
  coarse = matchMedia('(pointer: coarse)'),
  light?: EventTarget & { matches: boolean },
) {
  let x: number | undefined
  let y: number | undefined

  function move(clientX: number, clientY: number) {
    if (light && !light.matches) return
    x = clientX
    y = clientY
    wake()
  }

  function onPointer(event: PointerEvent) {
    if (!coarse.matches && event.pointerType !== 'touch') {
      move(event.clientX, event.clientY)
    }
  }

  function onLight(event: Event) {
    const point = (event as CustomEvent<{ x: number; y: number }>).detail
    move(point.x, point.y)
  }

  function reset() {
    x = y = undefined
    wake()
  }

  light?.addEventListener('change', reset)
  window.addEventListener('pointermove', onPointer, { passive: true })
  window.addEventListener('pointerdown', onPointer, { passive: true })
  window.addEventListener('candlelightmove', onLight, { passive: true })

  return {
    // Keep the initial light aligned with the viewport until the first input.
    get x() { return x ?? innerWidth * 0.69 },
    get y() { return y ?? innerHeight * 0.48 },
    destroy() {
      light?.removeEventListener('change', reset)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('candlelightmove', onLight)
    },
  }
}
