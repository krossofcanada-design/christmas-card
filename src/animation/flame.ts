const width = 72
const height = 78
const baseX = 36
const baseY = 66
const flameHeight = 43

export const flameFrame = { width, height, baseX, baseY, flameHeight }

export function flameFlicker(time: number) {
  return Math.sin(time * 9.1) * 0.7 + Math.sin(time * 15.7 + 1.3) * 0.3
}

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

export function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function createFlamePainter(canvas: HTMLCanvasElement, density = 2) {
  const context = canvas.getContext('2d')
  if (!context) return

  canvas.width = width * density
  canvas.height = height * density
  const image = context.createImageData(canvas.width, canvas.height)

  return (time: number, bend = 0, stretch = 0, swell = 0) => {
    const flicker = flameFlicker(time)
    const drawnHeight = flameHeight + stretch - Math.abs(bend) * 0.12 - swell * 4 + flicker * 1.9
    const { data } = image
    data.fill(0)

    for (let row = 0; row < image.height; row++) {
      const rise = (baseY - (row + 0.5) / density) / drawnHeight
      if (rise < -0.035 || rise > 1.06) continue
      const level = clamp(rise, 0, 1)
      const sway = Math.sin(time * 7.4 - level * 5.6) * 1.25
        + Math.sin(time * 12.3 - level * 9.1) * 0.5
      const center = baseX + level ** 1.5 * (bend + sway + 1.5)
      const silhouette = Math.sin(Math.PI * level ** 0.82) ** 0.72
      // Keep the base pinned and let the middle of the flame billow in the gust.
      const bulge = swell * 2.7 * Math.sin(Math.PI * level)
      const radius = 0.5 + silhouette * (7.5 - 3.5 * level + flicker * 0.48) + bulge
      const vertical = smoothstep(-0.035, 0.065, rise) * (1 - smoothstep(0.88, 1.04, rise))
      const left = Math.max(0, Math.floor((center - radius * 2.6) * density))
      const right = Math.min(image.width, Math.ceil((center + radius * 2.6) * density))

      for (let column = left; column < right; column++) {
        const distance = ((column + 0.5) / density - center) / radius
        const edge = Math.abs(distance)
        const shell = 1 - smoothstep(0.65, 1.12, edge)
        const haze = Math.exp(-edge * edge * 1.35) * 0.15
        const inner = Math.exp(-((distance + 0.13) ** 2) * 4.3)
        const coolBase = 1 - smoothstep(0, 0.23, level)
        const darkCore = coolBase * Math.exp(-(distance ** 2) * 8) * 0.68
        const index = (row * image.width + column) * 4

        data[index] = 255 - coolBase * (75 - inner * 25)
        data[index + 1] = 218 + inner * 31 - coolBase * 30
        data[index + 2] = 112 + inner * 130 + coolBase * (125 - inner * 78)
        data[index + 3] = 255 * vertical * (shell * (0.63 + inner * 0.37) + haze)
          * (1 - darkCore)
      }
    }
    context.putImageData(image, 0, 0)
  }
}
