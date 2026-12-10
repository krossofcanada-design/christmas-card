import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const suspensionHeight = 4.7
const smokeOutlet = 1.44
const swayAngle = (seconds: number) => 0.045 * Math.sin(seconds * 1.05)
const turnAngle = (seconds: number) => 0.18 + 0.11 * Math.sin(seconds * 1.05 - 0.8)

function makeSmokeTexture(variant: number) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const ctx = tile.getContext('2d')!
  const pixels = ctx.createImageData(tile.width, tile.height)
  for (let row = 0; row < tile.height; row++) {
    for (let col = 0; col < tile.width; col++) {
      const x = col / 48 - 1
      const y = row / 48 - 1
      // Overlapping soft wisps create an uneven silhouette with no repeating grain.
      const bend = 0.24 * Math.sin(y * 2.8 + variant * 2.1)
      const core = Math.exp(-((x - bend) ** 2 * 9 + (y + 0.12) ** 2 * 3))
      const curl = Math.exp(-((x + bend + 0.28) ** 2 * 14 + (y - 0.32) ** 2 * 13))
      const edge = Math.max(0, 1 - (x ** 2 + y ** 2)) ** 1.4
      const density = edge * (0.66 * core + 0.28 * curl)
      const index = (row * tile.width + col) * 4
      pixels.data.set([255, 255, 255, Math.round(255 * density)], index)
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return new THREE.CanvasTexture(tile)
}

function disposeModel(model: THREE.Object3D) {
  model.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    materials.forEach(material => material.dispose())
  })
}

export default function Censer({ light }: { light: boolean }) {
  const holder = useRef<HTMLDivElement>(null)
  const lightEnabled = useRef(light)
  const invalidate = useRef<() => void>(() => {})
  const [ready, setReady] = useState(false)

  useEffect(() => {
    lightEnabled.current = light
    invalidate.current()
  }, [light])

  useEffect(() => {
    const element = holder.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      // The still image remains visible on devices without WebGL.
      return
    }

    const canvas = renderer.domElement
    element.append(canvas)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 2, -2, 0.1, 30)
    camera.position.set(0, 2.47, 10)
    camera.lookAt(0, 2.4, 0)
    const generator = new THREE.PMREMGenerator(renderer)
    const studio = new RoomEnvironment()
    const reflections = generator.fromScene(studio, 0.05)
    studio.dispose()
    generator.dispose()
    scene.environment = reflections.texture
    scene.environmentIntensity = 0.58
    const key = new THREE.DirectionalLight(0xffe5c0, 2.45)
    key.position.set(-3, 4, 5)
    const rim = new THREE.DirectionalLight(0xffbd75, 1.2)
    rim.position.set(3, 2, -3)
    const flame = new THREE.PointLight(0xffac59, 0, 7, 2)
    scene.add(key, rim, flame)

    const suspension = new THREE.Group()
    suspension.position.y = suspensionHeight
    scene.add(suspension)

    const smokeTextures = [0, 1, 2].map(makeSmokeTexture)
    const smoke = Array.from({ length: 22 }, (_, index) => {
      const material = new THREE.SpriteMaterial({
        map: smokeTextures[index % smokeTextures.length],
        transparent: true,
        depthWrite: false,
        color: 0xe4d7ca,
      })
      const sprite = new THREE.Sprite(material)
      sprite.position.z = .12
      sprite.renderOrder = 2 + index
      scene.add(sprite)
      return sprite
    })

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = new THREE.Vector2()
    const flameTarget = new THREE.Vector3()
    let hasPointer = false
    let visible = false
    let available = true
    let disposed = false
    let model: THREE.Object3D | undefined
    let frame = 0
    let previous = 0
    let seconds = 0

    function render(now: number) {
      frame = 0
      const delta = previous ? Math.min((now - previous) / 1000, .05) : 0
      previous = now
      if (!reducedMotion.matches) seconds += delta
      const time = reducedMotion.matches ? 0 : seconds
      suspension.rotation.z = swayAngle(time)
      suspension.rotation.y = turnAngle(time)

      if (lightEnabled.current) {
        const rect = canvas.getBoundingClientRect()
        const x = hasPointer ? pointer.x : innerWidth * .69
        const y = hasPointer ? pointer.y : innerHeight * .48
        flameTarget.set(
          THREE.MathUtils.lerp(camera.left, camera.right, (x - rect.left) / rect.width),
          2.4 + THREE.MathUtils.lerp(camera.top, camera.bottom, (y - rect.top) / rect.height),
          1.1,
        )
        flame.position.lerp(flameTarget, delta && !reducedMotion.matches ? 1 - Math.exp(-delta * 18) : 1)
        flame.intensity = 8 * (1 + .11 * Math.sin(time * 11) + .06 * Math.sin(time * 23))
      } else {
        flame.intensity = 0
      }

      smoke.forEach((sprite, index) => {
        const lifetime = 3.8 + 0.35 * Math.sin(index * 2.4)
        const offset = index / smoke.length + 0.014 * Math.sin(index * 2.1)
        const phase = (time + offset * lifetime) % lifetime
        const age = phase / lifetime
        const birthAngle = swayAngle(time - phase)
        const drop = suspensionHeight - smokeOutlet
        const birthTime = time - phase
        // Fresh smoke follows the censer. Older wisps spread and bend in the air.
        const drift = age ** 1.45
        sprite.position.x = drop * Math.sin(birthAngle)
          + drift * (0.26 + 0.25 * Math.sin(phase * 1.6 + birthTime * 0.9))
        sprite.position.y = suspensionHeight - drop * Math.cos(birthAngle)
          + 1.6 * age * (1 + 0.09 * Math.sin(index * 2.4))
        sprite.position.z = -0.08 + drift * 0.34
        sprite.scale.set(0.23 + 1.05 * drift, 0.38 + 0.72 * age, 1)
        sprite.material.rotation = drift * (0.45 + 0.55 * Math.sin(birthTime + phase * 0.8))
        sprite.material.opacity = Math.min(1, age * 7) * (1 - age) ** 1.2 * 0.48
      })

      renderer.render(scene, camera)
      if (!reducedMotion.matches) wake()
    }

    function wake() {
      if (!frame && model && available && visible && !document.hidden) {
        frame = requestAnimationFrame(render)
      }
    }

    function synchronize() {
      if (visible && !document.hidden && available) {
        wake()
      } else {
        cancelAnimationFrame(frame)
        frame = 0
        previous = 0
      }
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = element
      if (!width || !height) return
      const vertical = 5.02
      camera.top = vertical / 2
      camera.bottom = -vertical / 2
      const halfWidth = camera.top * width / height
      camera.right = .33 + halfWidth
      camera.left = .33 - halfWidth
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      wake()
    }

    function track(clientX: number, clientY: number) {
      pointer.set(clientX, clientY)
      hasPointer = true
      wake()
    }

    function trackPointer(event: PointerEvent) {
      track(event.clientX, event.clientY)
    }

    function trackTouch(event: TouchEvent) {
      const finger = event.touches[0]
      if (finger) track(finger.clientX, finger.clientY)
    }

    function contextLost(event: Event) {
      event.preventDefault()
      available = false
      setReady(false)
      synchronize()
    }

    function contextRestored() {
      // The still also covers the scene if the browser later drops the restored context.
      available = true
      if (model) setReady(true)
      wake()
    }

    invalidate.current = wake
    reducedMotion.addEventListener('change', synchronize)
    const sizeObserver = new ResizeObserver(resize)
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      synchronize()
    })
    resize()
    sizeObserver.observe(element)
    visibilityObserver.observe(element)
    window.addEventListener('pointermove', trackPointer, { passive: true })
    window.addEventListener('pointerdown', trackPointer, { passive: true })
    window.addEventListener('touchmove', trackTouch, { passive: true })
    document.addEventListener('visibilitychange', synchronize)
    canvas.addEventListener('webglcontextlost', contextLost)
    canvas.addEventListener('webglcontextrestored', contextRestored)

    new GLTFLoader().load('./art/censer.glb', ({ scene: asset }) => {
      if (disposed) return disposeModel(asset)
      model = asset
      asset.position.y = -suspensionHeight
      suspension.add(asset)
      setReady(available)
      wake()
    }, undefined, () => {
      if (!disposed) setReady(false)
    })

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      invalidate.current = () => {}
      reducedMotion.removeEventListener('change', synchronize)
      sizeObserver.disconnect()
      visibilityObserver.disconnect()
      document.removeEventListener('visibilitychange', synchronize)
      window.removeEventListener('pointermove', trackPointer)
      window.removeEventListener('pointerdown', trackPointer)
      window.removeEventListener('touchmove', trackTouch)
      canvas.removeEventListener('webglcontextlost', contextLost)
      canvas.removeEventListener('webglcontextrestored', contextRestored)
      if (model) disposeModel(model)
      smoke.forEach(sprite => sprite.material.dispose())
      smokeTextures.forEach(texture => texture.dispose())
      reflections.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }, [])

  return <div className="censer" ref={holder} data-ready={ready} aria-hidden="true">
    <img src="./art/censer-still.webp" alt="" />
  </div>
}
