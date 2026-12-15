import Display from './components/Display'
import { reducedMotion, candlelight } from './display'
import { useSyncExternalStore, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { paceArtwork } from './animation/pace'
import Opening from './components/Opening'
import Scene from './components/Scene'
import Candlelight from './components/Candlelight'
import { scenes, type SceneInfo } from './content/scenes'

const legacySceneIds = new Map<string, SceneInfo['id']>([
  ['bebudelsen', 'annunciation'],
  ['besoegelsen', 'visitation'],
  ['foedslen', 'nativity'],
])

function scrollToTop() {
  document.getElementById('indledning')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' })
}

export default function App() {
  const light = useSyncExternalStore(candlelight.subscribe, candlelight.snapshot)
  const reduced = useSyncExternalStore(reducedMotion.subscribe, reducedMotion.snapshot)
  const [showScrollCue, setShowScrollCue] = useState(() => window.scrollY <= 0)
  const [showBackToTop, setShowBackToTop] = useState(false)

  const artwork = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const pace = paceArtwork(artwork.current!)
    let live = true
    function followHash() {
      if (!live) return
      const anchor = window.location.hash.slice(1)
      const sceneId = legacySceneIds.get(anchor)
      const initial = document.getElementById(sceneId ?? anchor)
      if (sceneId && initial) {
        window.history.replaceState(window.history.state, '', `#${sceneId}`)
      }
      if (initial) pace.reveal(initial)
    }
    document.fonts.ready.then(followHash)
    window.addEventListener('hashchange', followHash)
    return () => {
      live = false
      window.removeEventListener('hashchange', followHash)
      pace.destroy()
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
    <div className={`card ${reduced ? 'still' : 'moving'} ${light ? 'lit' : 'daylight'}`}>
      <Display />
      <div className="art-track">
        <div className="art-frame">
          <main ref={artwork}>
            <div className="mosaic" aria-hidden="true">
              <div className="mosaic-star-glow" />
            </div>
            <Opening />
            {scenes.map((scene) => (
              <Scene key={scene.id} scene={scene} />
            ))}
          </main>
        </div>
      </div>
      <Candlelight enabled={light} />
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
    </div>
  )
}
