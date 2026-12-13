import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { setupReadingStops } from './animation/scenes'
import Opening from './components/Opening'
import Scene from './components/Scene'
import Candlelight from './components/Candlelight'
import { scenes, type SceneInfo } from './content/scenes'
import { messages } from './content/messages'

const readingStops = scenes.flatMap(({ id }) => messages[id].map((_, index) => `${id}-${index}`))

const legacySceneIds = new Map<string, SceneInfo['id']>([
  ['bebudelsen', 'annunciation'],
  ['besoegelsen', 'visitation'],
  ['foedslen', 'nativity'],
])

function scrollToTop() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('indledning')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
}

export default function App() {
  const [showScrollCue, setShowScrollCue] = useState(() => window.scrollY <= 0)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const story = useRef<HTMLDivElement>(null)
  const composition = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const reading = setupReadingStops(story.current!, composition.current!)
    let live = true
    document.fonts.ready.then(() => {
      if (!live) return
      const anchor = window.location.hash.slice(1)
      const sceneId = legacySceneIds.get(anchor)
      const initial = document.getElementById(sceneId ?? anchor)
      if (sceneId && initial) {
        window.history.replaceState(window.history.state, '', `#${sceneId}`)
      }
      if (initial) reading.scrollToSection(initial)
    })
    return () => {
      live = false
      reading.destroy()
    }
  }, [])
  useEffect(() => {
    function updateScrollControls() {
      const pastTop = window.scrollY > 0
      setShowBackToTop(pastTop)
      if (pastTop) setShowScrollCue(false)
    }

    window.addEventListener('scroll', updateScrollControls, { passive: true })
    updateScrollControls()
    return () => window.removeEventListener('scroll', updateScrollControls)
  }, [])

  return (
    <>
      <div className="story-scroll" ref={story}>
        {readingStops.reduceRight<ReactNode>((content, stop) => (
          <div className="reading-stop" key={stop}>{content}</div>
        ), <main ref={composition}>
          <div className="mosaic" aria-hidden="true">
            <div className="mosaic-star-glow" />
          </div>
          <Opening />
          {scenes.map((scene) => (
            <Scene key={scene.id} scene={scene} />
          ))}
        </main>)}
      </div>
      <Candlelight />
      {showBackToTop && (
        <button className="back-to-top" type="button" onClick={scrollToTop}>
          Back to top
        </button>
      )}
      {showScrollCue && (
        <div className="scroll-cue" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}
    </>
  )
}
