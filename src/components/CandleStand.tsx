import { nearestWick } from '../animation/keyboardFlame'
import { reducedMotion as motion, candlelight } from '../display'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { trackLightPointer } from '../animation/lightPointer'
import { createFlamePainter, flameFlicker, flameFrame } from '../animation/flame'

// Set to false to restore the original, fully lit stand.
const interactiveCandles = true
// Ordered by measured wax height in orthodox-candle-stand.glb.
const shortestCandles = new Set([8, 30, 18, 19, 14, 24, 12])

type WickTarget = { id: number; x: number; y: number; lit: boolean; light: () => void }

function makeFlameTextures() {
  // Share a few staggered phases across the candle bank to keep texture uploads small.
  return [0, 0.37, 0.73, 1.16].flatMap((phase) => {
    const canvas = document.createElement('canvas')
    const paint = createFlamePainter(canvas, 1)
    if (!paint) return []
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.generateMipmaps = false
    texture.minFilter = THREE.LinearFilter
    const material = new THREE.SpriteMaterial({ map: texture, depthWrite: false, toneMapped: false })
    return [{ material, phase, paint, texture }]
  })
}

function lightWax(material: THREE.Material, wickLights: THREE.Vector4[]) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wickLights = { value: wickLights }
    shader.vertexShader = 'varying vec3 waxPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nwaxPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    )
    shader.fragmentShader = `varying vec3 waxPosition;
      uniform vec4 wickLights[${wickLights.length}];
      ${shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        float wickLight = 0.0;
        for (int i = 0; i < ${wickLights.length}; i++) {
          vec3 offset = waxPosition - wickLights[i].xyz;
          float falloff = max(0.0, 1.0 - dot(offset, offset) * 65.0);
          wickLight += wickLights[i].w * falloff * falloff;
        }
        totalEmissiveRadiance += vec3(1.0, 0.43, 0.13) * min(wickLight, 1.0);
      `)}
    `
  }
}

function makeLightStamp(reflected: boolean) {
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 96
  const context = stamp.getContext('2d')!
  const glow = context.createRadialGradient(48, 48, 0, 48, 48, 48)
  glow.addColorStop(0, reflected ? 'rgb(255 197 125 / 85%)' : 'rgb(255 245 215 / 96%)')
  glow.addColorStop(0.10, reflected ? 'rgb(255 183 100 / 72%)' : 'rgb(255 200 114 / 66%)')
  glow.addColorStop(0.23, reflected ? 'rgb(255 166 78 / 57%)' : 'rgb(255 169 73 / 36%)')
  glow.addColorStop(0.52, reflected ? 'rgb(255 154 65 / 32%)' : 'rgb(255 148 60 / 19%)')
  glow.addColorStop(0.76, 'rgb(255 138 46 / 7%)')
  glow.addColorStop(1, 'rgb(255 138 46 / 0%)')
  context.fillStyle = glow
  context.fillRect(0, 0, 96, 96)
  return stamp
}

function prepareLightLayer(context: CanvasRenderingContext2D, rect: DOMRect, scale: number) {
  const width = Math.max(1, Math.round(rect.width * scale))
  const height = Math.max(1, Math.round(rect.height * scale))
  if (context.canvas.width !== width) context.canvas.width = width
  if (context.canvas.height !== height) context.canvas.height = height
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, rect.width, rect.height)
}

function disposeStand(model: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  const bitmaps = new Set<ImageBitmap>()

  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    geometries.add(object.geometry)
    const meshMaterials = Array.isArray(object.material) ? object.material : [object.material]
    meshMaterials.forEach((material) => materials.add(material))
  })
  materials.forEach((material) => {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) textures.add(value)
    }
    material.dispose()
  })
  geometries.forEach((geometry) => geometry.dispose())
  textures.forEach((texture) => {
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) {
      bitmaps.add(texture.image)
    }
    texture.dispose()
  })
  bitmaps.forEach((bitmap) => bitmap.close())
}

export default function CandleStand() {
  const holder = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const halosRef = useRef<HTMLCanvasElement>(null)
  const [selected, setSelected] = useState<number>()
  const [announcement, setAnnouncement] = useState('')
  const [targets, setTargets] = useState<WickTarget[]>([])
  const [ready, setReady] = useState(false)
  const [hint, setHint] = useState<'waiting' | 'visible' | 'done'>('waiting')

  useEffect(() => {
    if (!ready || !interactiveCandles) return
    // The tallest wicks sit about one fifth of the way down the stand.
    // Separate thresholds prevent small scrolls from restarting the prompt.
    const observer = new IntersectionObserver(entries => {
      for (const { intersectionRatio } of entries) {
        if (intersectionRatio < 0.15) setHint('waiting')
        else if (intersectionRatio >= 0.25) setHint(current => current === 'waiting' ? 'visible' : current)
      }
    }, { threshold: [0.15, 0.25] })
    observer.observe(holder.current!)
    return () => observer.disconnect()
  }, [ready])

  useEffect(() => {
    if (hint !== 'visible') return
    const timer = window.setTimeout(() => setHint('done'), 6000)
    return () => window.clearTimeout(timer)
  }, [hint])

  useEffect(() => {
    const element = holder.current!
    const canvas = canvasRef.current!
    const field = element.parentElement
    const dimmer = document.querySelector<HTMLElement>('.cursor-light')
    const haloCanvas = halosRef.current
    const haloContext = halosRef.current?.getContext('2d')
    const reflectionCanvas = field?.querySelector<HTMLCanvasElement>('.nativity-candle-light')
    const reflectionContext = reflectionCanvas?.getContext('2d')
    const haloStamp = haloContext && makeLightStamp(false)
    const reflectionStamp = reflectionContext && makeLightStamp(true)
    const projectedFlame = new THREE.Vector3()
    const touchLight = matchMedia('(pointer: coarse)')
    const viewport = window.visualViewport
    function magnified() {
      return (viewport?.scale ?? 1) > 1.01
    }
    const camera = new THREE.OrthographicCamera(-1.115, 1.115, 1, -1, 0.1, 30)
    camera.position.set(0, 1.12, 6)
    camera.lookAt(0, 0.24, 0)
    camera.updateMatrixWorld()

    const scene = new THREE.Scene()
    scene.environmentIntensity = 0.58
    const key = new THREE.DirectionalLight(0xffe5c0, 2.25)
    key.position.set(-3, 4, 5)
    const rim = new THREE.DirectionalLight(0xffbd75, 0.9)
    rim.position.set(3, 2, -3)
    const candleFill = new THREE.PointLight(0xffb465, 0.65, 2)
    candleFill.position.set(0, 0.72, 0.25)
    const flame = new THREE.PointLight(0xffac59, 8, 7, 2)
    scene.add(key, rim, candleFill, flame)

    const lightPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(
      camera.getWorldDirection(new THREE.Vector3()),
      new THREE.Vector3(0, 0.26, 1.4)
    )
    const ray = new THREE.Raycaster()
    const projectedPointer = new THREE.Vector2()
    const lightTarget = new THREE.Vector3()
    let renderer: THREE.WebGLRenderer | undefined
    let reflections: THREE.WebGLRenderTarget | undefined
    let model: THREE.Object3D | undefined
    let flameTextures: ReturnType<typeof makeFlameTextures> = []
    let lastFlameFrame: number | undefined
    const flames: THREE.Mesh[] = []
    const candles: { id: number; flame: THREE.Object3D; litAt: number; size: THREE.Vector3 }[] = []
    const wickLights: THREE.Vector4[] = []
    let started = false
    let disposed = false
    let visible = false
    let contextAvailable = true
    let painted = false
    let frame = 0
    let previous = 0
    let lightTime = 0
    let flameTime = 0
    let lightingDirty = true
    const ignitionDuration = 0.4
    let ignitionEnd = 0

    function setReflections() {
      if (!renderer) return
      reflections?.dispose()
      const generator = new THREE.PMREMGenerator(renderer)
      const room = new RoomEnvironment()
      try {
        reflections = generator.fromScene(room, 0.05)
        scene.environment = reflections.texture
      } finally {
        room.dispose()
        generator.dispose()
      }
    }

    function revealCandleLight(
      rect: DOMRect,
      left: number,
      right: number,
      top: number,
      bottom: number,
      opacity: number,
      pulse = 0.6
    ) {
      // The candle bank lifts the dimming layer around the wicks so the
      // original artwork and wax show through at nearly full brightness.
      const centerX = rect.left + (left + right) / 2
      const centerY = rect.top + (top + bottom) / 2
      const radiusX = (right - left) * 0.96 + 24
      const radiusY = (bottom - top) * 0.93 + 55
      const centerOpacity = 1 - opacity * (0.6 + 0.37 * pulse)
      const edgeOpacity = 1 - opacity * (0.32 + 0.22 * pulse)
      dimmer?.style.setProperty('--candle-stand-reveal',
        `radial-gradient(ellipse ${radiusX}px ${radiusY}px at ${centerX}px ${centerY}px, rgb(0 0 0 / ${centerOpacity}) 51%, rgb(0 0 0 / ${edgeOpacity}) 77%, black 100%)`
      )
    }

    function paintCandleLight(rect: DOMRect) {
      const opacity = Number(getComputedStyle(element).opacity)
      const reflectionTime = motion.matches ? 0 : lightTime
      // Keep the large mask steady on phones. Local flames still flicker at normal zoom.
      const reflectionPulse = touchLight.matches ? 0.51
        : 0.51 + 0.27 * Math.sin(reflectionTime * 2.4) + 0.12 * flameFlicker(reflectionTime)
      // Modulate the finished reflection so overlapping candle stamps cannot flatten the pulse.
      reflectionCanvas?.style.setProperty('--candle-reflection-pulse', String(reflectionPulse))
      const reflectionRect = reflectionCanvas?.getBoundingClientRect()
      if (haloCanvas && haloContext) {
        haloCanvas.style.opacity = String(opacity)
        haloCanvas.hidden = false
        prepareLightLayer(haloContext, rect, Math.min(devicePixelRatio, 1.5))
      }
      if (reflectionContext && reflectionRect) prepareLightLayer(reflectionContext, reflectionRect, 0.5)
      let left = Infinity
      let right = -Infinity
      let top = Infinity
      let bottom = -Infinity
      let lightCount = 0
      for (const [index, source] of flames.entries()) {
        const candle = candles[index]
        if (!candle.flame.visible) continue
        const strength = motion.matches ? 1 : Math.min(1, (flameTime - candle.litAt) / ignitionDuration)
        candle.flame.scale.copy(candle.size).multiplyScalar(strength)
        lightCount += strength
        source.localToWorld(projectedFlame.set(0, 0.042, 0)).project(camera)
        const x = (projectedFlame.x + 1) * rect.width / 2
        const y = (1 - projectedFlame.y) * rect.height / 2
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
        const phase = index * 2.39
        const flicker = 0.78 + 0.13 * Math.sin(lightTime * 5.2 + phase)
          + 0.08 * Math.sin(lightTime * 9.7 + phase * 0.61)
        wickLights[index].w = flicker * 1.05 * strength

        if (haloContext && haloStamp) {
          const radius = rect.width * (0.039 + 0.007 * flicker)
          haloContext.globalAlpha = flicker * strength
          haloContext.drawImage(haloStamp, x - radius, y - radius, radius * 2, radius * 2)
        }
        if (reflectionContext && reflectionRect && reflectionStamp) {
          const flamePhase = flameTextures.length
            ? flameTextures[index % flameTextures.length].phase
            : phase
          const reflectedFlicker = flameFlicker(reflectionTime + flamePhase)
          const radius = rect.width * (0.114 + 0.006 * reflectedFlicker)
          const iconX = rect.left + x - reflectionRect.left
          const iconY = rect.top + y - reflectionRect.top - radius * 0.95
          reflectionContext.globalAlpha = (0.74 + 0.11 * reflectedFlicker) * strength
          reflectionContext.drawImage(reflectionStamp, iconX - radius, iconY - radius, radius * 2, radius * 2)
        }
      }
      if (flames.length) candleFill.intensity = 0.65 * lightCount / flames.length
      if (lightCount) revealCandleLight(rect, left, right, top, bottom, opacity, reflectionPulse)
    }

    function render(now: number) {
      frame = 0
      if (!renderer || !model) return
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const delta = previous ? Math.min((now - previous) / 1000, 0.05) : 0
      previous = now
      // Keep wick motion independent of the wider reflections and lighting.
      const zoomed = magnified()
      if (!motion.matches) {
        flameTime += delta
        if (!zoomed) lightTime += delta
      }
      const flameAnimationFrame = motion.matches ? -1 : Math.floor(flameTime * 30)
      if (zoomed && !lightingDirty && flameAnimationFrame === lastFlameFrame) {
        if (!motion.matches) wake(false)
        return
      }
      if (flameAnimationFrame !== lastFlameFrame) {
        lastFlameFrame = flameAnimationFrame
        for (const { paint, phase, texture } of flameTextures) {
          paint(motion.matches ? phase : flameTime + phase)
          texture.needsUpdate = true
        }
      }

      const { x, y } = pointer
      projectedPointer.set(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2)
      ray.setFromCamera(projectedPointer, camera)
      if (ray.ray.intersectPlane(lightPlane, lightTarget)) {
        const ease = delta && !motion.matches && !touchLight.matches && !zoomed ? 1 - Math.exp(-delta * 18) : 1
        flame.position.lerp(lightTarget, ease)
      }
      flame.intensity = motion.matches || touchLight.matches
        ? 8
        : 8 * (1 + 0.11 * Math.sin(lightTime * 11) + 0.06 * Math.sin(lightTime * 23))
      if (!zoomed || lightingDirty) {
        paintCandleLight(rect)
        lightingDirty = !motion.matches && flameTime < ignitionEnd
      }
      renderer.render(scene, camera)
      if (!painted) {
        painted = true
        setReady(true)
      }
      if (!motion.matches) wake(false)
    }

    function wake(refreshLight = true) {
      if (refreshLight) lightingDirty = true
      if (!frame && model && visible && !document.hidden && contextAvailable) {
        frame = requestAnimationFrame(render)
      }
    }

    function synchronize() {
      if (visible && !document.hidden && contextAvailable) {
        if (!model) {
          const rect = canvas.getBoundingClientRect()
          if (rect.width && rect.height) {
            revealCandleLight(rect, rect.width * 0.1, rect.width * 0.9, rect.height * 0.08,
              rect.height * 0.66, Number(getComputedStyle(element).opacity))
          }
        }
        wake()
      } else {
        cancelAnimationFrame(frame)
        frame = 0
        previous = 0
        if (haloCanvas) haloCanvas.hidden = true
        dimmer?.style.removeProperty('--candle-stand-reveal')
      }
    }

    function positionWicks() {
      if (!interactiveCandles) return
      setTargets(candles.map(candle => {
        const point = candle.flame.getWorldPosition(new THREE.Vector3()).project(camera)
        return {
          id: candle.id,
          lit: candle.flame.visible,
          x: (1 + point.x) * 50,
          y: (1 - point.y) * 50,
          light() {
            if (candle.flame.visible) return
            candle.litAt = motion.matches ? -Infinity : flameTime
            ignitionEnd = candle.litAt + ignitionDuration
            setAnnouncement(`Candle ${candle.id} lit.`)
            setHint('done')
            candle.flame.visible = true
            positionWicks()
            wake()
          },
        }
      }))
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = element
      if (!renderer || !width || !height) return
      const halfHeight = camera.right * height / width
      camera.top = halfHeight
      camera.bottom = -halfHeight
      camera.updateProjectionMatrix()
      positionWicks()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
      renderer.setSize(width, height, false)
      wake()
    }

    function start() {
      started = true
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.05
        setReflections()
      } catch (error) {
        console.warn('Could not initialize the 3D candle stand.', error)
        return // Keep the still image visible when WebGL setup fails.
      }
      resize()
      new GLTFLoader().load('./art/orthodox-candle-stand.glb', (gltf) => {
        if (disposed) {
          disposeStand(gltf.scene)
          return
        }
        model = gltf.scene
        scene.add(model)
        flameTextures = makeFlameTextures()
        const worldScale = new THREE.Vector3()
        const waxMaterials = new Set<THREE.Material>()
        model.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          if (!/^Flame_\d+$/.test(object.name)) {
            for (const material of materials) {
              if (/^(Light )?Beeswax$|^Melted Wax$/.test(material.name)) waxMaterials.add(material)
            }
            return
          }
          flames.push(object)
          const wick = object.getWorldPosition(new THREE.Vector3())
          wickLights.push(new THREE.Vector4(wick.x, wick.y, wick.z, 0))
          let visual: THREE.Object3D = object
          if (flameTextures.length) {
            object.geometry.computeBoundingBox()
            const bounds = object.geometry.boundingBox!
            const height = (bounds.max.y - bounds.min.y) * object.getWorldScale(worldScale).y
            const size = height / flameFrame.flameHeight
            const { material } = flameTextures[(flames.length - 1) % flameTextures.length]
            const sprite = new THREE.Sprite(material)
            sprite.position.copy(wick)
            sprite.center.set(flameFrame.baseX / flameFrame.width, 1 - flameFrame.baseY / flameFrame.height)
            sprite.scale.set(flameFrame.width * size, flameFrame.height * size, 1)
            scene.add(sprite)
            object.visible = false
            visual = sprite
          }
          const id = Number(object.name.slice('Flame_'.length))
          visual.visible = !interactiveCandles || shortestCandles.has(id)
          candles.push({ id, flame: visual, litAt: -Infinity, size: visual.scale.clone() })
        })
        positionWicks()
        if (wickLights.length) waxMaterials.forEach((material) => lightWax(material, wickLights))
        wake()
      }, undefined, (error) => {
        console.warn('Could not load the 3D candle stand.', error)
        if (!disposed) setReady(false)
      })
    }

    function contextLost(event: Event) {
      event.preventDefault()
      contextAvailable = false
      painted = false
      if (reflectionCanvas) reflectionCanvas.width = 1
      setReady(false)
      synchronize()
    }

    function contextRestored() {
      try {
        setReflections()
      } catch {
        return
      }
      contextAvailable = true
      wake()
    }

    let wasMagnified = magnified()
    function zoomChanged() {
      const zoomed = magnified()
      if (zoomed === wasMagnified) return
      wasMagnified = zoomed
      wake()
    }

    const sizeObserver = new ResizeObserver(resize)
    function refreshVisibility() {
      const bounds = (field ?? element).getBoundingClientRect()
      visible = bounds.bottom > 0 && bounds.top < innerHeight
      if (visible && !started) start()
      synchronize()
    }

    const visibilityObserver = new IntersectionObserver(refreshVisibility)
    viewport?.addEventListener('resize', zoomChanged)
    sizeObserver.observe(element)
    visibilityObserver.observe(field ?? element)
    const pointer = trackLightPointer(wake, touchLight, candlelight)
    window.addEventListener('scroll', refreshVisibility, { passive: true })
    document.addEventListener('visibilitychange', synchronize)
    motion.addEventListener('change', synchronize)
    canvas.addEventListener('webglcontextlost', contextLost)
    canvas.addEventListener('webglcontextrestored', contextRestored)
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      viewport?.removeEventListener('resize', zoomChanged)
      sizeObserver.disconnect()
      visibilityObserver.disconnect()
      pointer.destroy()
      window.removeEventListener('scroll', refreshVisibility)
      document.removeEventListener('visibilitychange', synchronize)
      motion.removeEventListener('change', synchronize)
      canvas.removeEventListener('webglcontextlost', contextLost)
      canvas.removeEventListener('webglcontextrestored', contextRestored)
      if (model) disposeStand(model)
      for (const { material, texture } of flameTextures) {
        material.dispose()
        texture.dispose()
      }
      reflections?.dispose()
      if (reflectionCanvas) reflectionCanvas.width = 1
      renderer?.dispose()
      dimmer?.style.removeProperty('--candle-stand-reveal')
    }
  }, [])

  const unlit = targets.filter(target => !target.lit)
  const current = unlit.find(target => target.id === selected) ?? unlit[0]

  function lightFocused(button: HTMLButtonElement, target: WickTarget) {
    const rect = button.getBoundingClientRect()
    const next = nearestWick(rect.left + rect.width / 2, rect.top + rect.height / 2)
    target.light()
    if (next) next.focus()
    else holder.current?.focus({ preventScroll: true })
  }

  function lightNearest(clientX: number, clientY: number) {
    const rect = holder.current!.getBoundingClientRect()
    const distance = (target: WickTarget) => Math.hypot(
      clientX - rect.left - target.x * rect.width / 100,
      clientY - rect.top - target.y * rect.height / 100
    )
    // Include lit wicks so tapping one cannot ignite its neighbor.
    targets.reduce((a, b) => distance(a) < distance(b) ? a : b).light()
  }

  return (
    <>
      <div className="candles" ref={holder} role="group" aria-label="Candle stand" tabIndex={-1} data-ready={ready}>
        <img src="./art/candles-still.webp" alt="" loading="lazy" />
        <canvas ref={canvasRef} aria-hidden="true" />
        {ready && interactiveCandles && current && (
          <span className="candle-hint" data-visible={hint === 'visible'}>
            Light a candle for your loved ones
            <span className="wick-instructions">Hover over a wick to light it. Press Esc to leave candle selection.</span>
          </span>
        )}
        {ready && unlit.map(target => (
          <button
            key={target.id}
            type="button"
            className="candle-wick"
            tabIndex={current === target ? 0 : -1}
            onFocus={() => setSelected(target.id)}
            aria-describedby="wick-help"
            aria-label={`Light candle ${target.id}`}
            style={{ left: `${target.x}%`, top: `${target.y}%` }}
            onClick={event => {
              if (event.detail === 0 && event.currentTarget === document.activeElement) {
                lightFocused(event.currentTarget, target)
              } else if (event.detail === 0) target.light()
              else lightNearest(event.clientX, event.clientY)
            }}
          />
        ))}
      </div>
      <span className="sr-only" id="wick-help">Use arrow keys to choose a candle, Enter or Space to light it, Shift plus Up or Down to scroll, and Escape to leave candle selection.</span>
      <span className="sr-only" role="status">{announcement}</span>
      <canvas ref={halosRef} className="candle-halos" aria-hidden="true" hidden />
    </>
  )
}
