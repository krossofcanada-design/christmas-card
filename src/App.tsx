import { useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import BrassSwitch from './components/BrassSwitch/BrassSwitch'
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
  const [backgroundLight, setBackgroundLight] = useState(false)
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
  return (
    <>
      <BrassSwitch
        light={backgroundLight}
        toggleLight={() => setBackgroundLight((on) => !on)}
      />
      <main>
        <div
          className="mosaic"
          aria-hidden="true"
        />
        <Opening light={!backgroundLight} />
        {scenes.map((scene) => (
          <Scene
            key={scene.id}
            scene={scene}
          />
        ))}
      </main>
      <Candlelight dimmed={!backgroundLight} />
    </>
  )
}
