import { useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Opening from './components/Opening'
import Scene from './components/Scene'
import Candlelight from './components/Candlelight'
import { scenes, type SceneInfo } from './content/scenes'

const legacySceneIds = new Map<string, SceneInfo['id']>([
  ['bebudelsen', 'annunciation'],
  ['besoegelsen', 'visitation'],
  ['foedslen', 'nativity'],
])

export default function App() {
  const [showScrollCue, setShowScrollCue] = useState(() => window.scrollY <= 0)

  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => {
      if (!live) return
      ScrollTrigger.refresh()
      const anchor = window.location.hash.slice(1)
      const sceneId = legacySceneIds.get(anchor)
      const initial = document.getElementById(sceneId ?? anchor)
      if (sceneId && initial) {
        window.history.replaceState(window.history.state, '', `#${sceneId}`)
      }
      if (initial) initial.scrollIntoView({ behavior: 'instant' })
    })
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    function hideAfterScroll() {
      if (window.scrollY <= 0) return
      setShowScrollCue(false)
      window.removeEventListener('scroll', hideAfterScroll)
    }

    window.addEventListener('scroll', hideAfterScroll, { passive: true })
    hideAfterScroll()
    return () => window.removeEventListener('scroll', hideAfterScroll)
  }, [])

  return (
    <>
      <main>
        <div
          className="mosaic"
          aria-hidden="true"
        >
          <div className="mosaic-star-glow" />
        </div>
        <Opening />
        {scenes.map((scene) => (
          <Scene
            key={scene.id}
            scene={scene}
          />
        ))}
      </main>
      <Candlelight />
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
