import { useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import BrassSwitch from './components/BrassSwitch/BrassSwitch'
import Opening from './components/Opening'
import Scene from './components/Scene'
import Candlelight from './components/Candlelight'
import { scenes } from './content/scenes'

export default function App() {
  const [backgroundLight, setBackgroundLight] = useState(false)
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => {
      if (!live) return
      ScrollTrigger.refresh()
      const initial = document.getElementById(window.location.hash.slice(1))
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
        <Opening />
        {scenes.map((scene) => (
          <Scene
            key={scene.id}
            scene={scene}
          />
        ))}
      </main>
      {!backgroundLight && (
        <div
          className="background-dim"
          aria-hidden="true"
        />
      )}
      <Candlelight />
    </>
  )
}
