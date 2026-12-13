import type { SceneInfo } from '../content/scenes'
import { messages, messageLanguage } from '../content/messages'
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
        <div className="icon-field" role="img" aria-label={scene.art}>
          <IconLayers id={scene.id} />
        </div>
        {scene.id === 'nativity' && <CandleStand />}
        {messages[scene.id].map((message, index) => (
          <div className={`message-slot message-slot-${index + 1}`} key={index}>
            <div className="scene-message" lang={messageLanguage}>
              {message.split('\n').map((part, i) => (
                <p key={i}>{part}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
