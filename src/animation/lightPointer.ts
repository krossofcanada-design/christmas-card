type LightPoint = { x: number; y: number }

export function publishLightPosition(x: number, y: number) {
  window.dispatchEvent(new CustomEvent<LightPoint>('candlelightmove', { detail: { x, y } }))
}

// Both 3D scenes follow the same light but wake and unmount independently.
export function trackLightPointer(
  wake: () => void,
  light: EventTarget & { matches: boolean },
) {
  let x: number | undefined
  let y: number | undefined

  function onLight(event: Event) {
    if (!light.matches) return
    const point = (event as CustomEvent<LightPoint>).detail
    x = point.x
    y = point.y
    wake()
  }

  function reset() {
    x = y = undefined
    wake()
  }

  light.addEventListener('change', reset)
  window.addEventListener('candlelightmove', onLight, { passive: true })

  return {
    // Keep the initial light aligned with the viewport until the first input.
    get x() { return x ?? innerWidth * 0.69 },
    get y() { return y ?? innerHeight * 0.48 },
    destroy() {
      light.removeEventListener('change', reset)
      window.removeEventListener('candlelightmove', onLight)
    },
  }
}
