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
        {scene.id === 'annunciation' && (
          <blockquote className="annunciation-verse gildable">
            “That holy thing which<br />
            shall be born of thee<br />
            shall be called the<br />
            Son of God.”
            <cite>St. Luke 1:35b</cite>
          </blockquote>
        )}
        {scene.id === 'visitation' && (
          <blockquote className="visitation-verse gildable">
            “Blessèd art thou<br />
            among women, and<br />
            blessèd is the fruit<br />
            of thy womb.”
            <cite>St. Luke 1:42</cite>
          </blockquote>
        )}
        {scene.id === 'nativity' && (
          <blockquote className="nativity-verse gildable">
            “And the Word was<br />
            made flesh, and<br />
            dwelt among us.”
            <cite>St. John 1:14a</cite>
          </blockquote>
        )}
        <div className="icon-field" role="img" aria-label={scene.art}>
          <IconLayers id={scene.id} />
        </div>
        {scene.id === 'nativity' && <CandleStand />}
      </div>
    </section>
  )
}
