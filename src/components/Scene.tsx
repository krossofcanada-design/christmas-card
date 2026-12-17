import { Fragment } from 'react'
import type { SceneInfo } from '../content/scenes'
import CandleStand from './CandleStand'
import GildedIcon from './GildedIcon'

function Layer({ name, file = name }: { name: string; file?: string }) {
  return <GildedIcon className={'layer ' + name} file={file} />
}

function IconLayers({ id }: { id: SceneInfo['id'] }) {
  if (id === 'annunciation') {
    return (
      <>
        <GildedIcon className="layer gabriel" file="gabriel" priority />
        <Layer name="mary" />
        <Layer name="tree" file="pomegranate" />
      </>
    )
  }

  if (id === 'visitation') {
    return (
      <>
        <Layer name="visitation-mary" />
        <Layer name="elizabeth" />
        <Layer name="flowers visitation-flowers-right" file="flowers" />
        <Layer name="flowers visitation-flowers-left" file="flowers" />
      </>
    )
  }

  return (
    <>
      <Layer name="mountains mountains-left" file="mountains" />
      <Layer name="mountains mountains-right" file="mountains" />
      <Layer name="bethlehem-star" />
      <GildedIcon
        className="layer nativity-angel"
        file="nativity-angel"
        goldMask="nativity-angel.webp"
      />
      <Layer name="flowers nativity-flowers-left" file="flowers" />
      <Layer name="flowers nativity-flowers-right" file="flowers" />
      <GildedIcon className="layer nativity" file="nativity">
        <canvas className="nativity-candle-light" aria-hidden="true" />
      </GildedIcon>
    </>
  )
}

export default function Scene({ scene }: { scene: SceneInfo }) {
  return (
    <section className={`scene scene-${scene.id}`} id={scene.id}>
      <div className="stage">
        <GildedIcon
          className={`layer scene-title ${scene.id}-title`}
          file={`${scene.id}-title`}
          goldMask={`${scene.id}-title.webp`}
          alt={scene.title}
        />
        <blockquote className={`${scene.id}-verse gildable`}>
          {scene.verse.map((line, index) => (
            <Fragment key={index}>
              {index > 0 && <br />}
              {line}
            </Fragment>
          ))}
          <cite>{scene.citation}</cite>
        </blockquote>
        <div className="icon-field" role="img" aria-label={`${scene.title}. ${scene.art}`}>
          <IconLayers id={scene.id} />
        </div>
        {scene.id === 'nativity' && <CandleStand />}
      </div>
    </section>
  )
}
