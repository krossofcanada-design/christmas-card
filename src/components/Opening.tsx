import Censer from './Censer'
import GildedIcon from './GildedIcon'

export default function Opening() {
  return (
    <section
      className="opening"
      id="indledning"
      aria-label="The Trinity"
      tabIndex={-1}
    >
      <div className="cover-art">
        <GildedIcon
          className="trinity"
          file="trinity"
          alt="The Holy Trinity by Andrei Rublev."
          priority
        />
        <GildedIcon className="layer opening-star" file="star" goldMask="star.webp" />
        <Censer />
      </div>
    </section>
  )
}
