import { useLayoutEffect, useRef } from 'react'
import { setupScene } from '../animation/scenes'
import { type SceneInfo } from '../content/scenes'
import { messages, messageLanguage } from '../content/messages'
import CandleStand from './CandleStand'
import GildedIcon from './GildedIcon'
import { Star } from './Symbols'

function Layer({ name, file = name }: { name: string; file?: string }) {
  return (
    <GildedIcon
      className={'layer ' + name}
      file={file}
    />
  )
}

function Mountains() {
  return (
    <>
      <Layer name="mountains" />
      <Layer
        name="mountains-right"
        file="mountains"
      />
    </>
  )
}

function IconLayers({ id }: { id: SceneInfo['id'] }) {
  if (id === 'annunciation')
    return (
      <>
        <GildedIcon
          className="layer gabriel"
          file="gabriel"
          priority
        />
        <Layer
          name="tree"
          file="pomegranate"
        />
        <Layer name="mary" />
      </>
    )
  if (id === 'visitation')
    return (
      <>
        <Layer
          name="flower-left"
          file="flowers"
        />
        <Layer
          name="flower-right"
          file="flowers"
        />
        <Layer name="visitation-mary" />
        <Layer name="elizabeth" />
        <Mountains />
      </>
    )
  return (
    <>
      <Mountains />
      <Layer name="bethlehem-star" />
      <Layer name="nativity-angel" />
      <GildedIcon className="layer nativity" file="nativity">
        <canvas className="nativity-candle-light" aria-hidden="true" />
      </GildedIcon>
      <CandleStand />
    </>
  )
}
export default function Scene({ scene }: { scene: SceneInfo }) {
  const section = useRef<HTMLElement>(null)
  useLayoutEffect(() => setupScene(section.current!, scene.id), [scene.id])
  return (
    <section
      className={`scene scene-${scene.id}`}
      id={scene.id}
      ref={section}
    >
      <div className="stage">
        <div
          className="icon-field"
          role="img"
          aria-label={scene.art}
        >
          <IconLayers id={scene.id} />
        </div>
        <div className="message-slot">
          <article
            className="prayer"
            aria-label="Christmas greeting"
          >
            <div
              className="paper gildable"
              aria-hidden="true"
            >
              <span className="foil" />
            </div>
            <div className="prayer-copy">
              <Star />
              <p lang={messageLanguage}>{messages[scene.id]}</p>
              <span
                className="closing-mark"
                aria-hidden="true"
              >
                ✧
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
