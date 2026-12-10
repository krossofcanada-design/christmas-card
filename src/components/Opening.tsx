import { useEffect, useState } from 'react'
import Censer from './Censer'
import GildedIcon from './GildedIcon'

export default function Opening({ light }: { light: boolean }) {
  const [showScrollCue, setShowScrollCue] = useState(() => window.scrollY <= 0)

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
    <section
      className="opening"
      id="indledning"
      aria-label="The Trinity"
    >
      <div className="cover-art">
        <GildedIcon
          className="trinity"
          file="trinity"
          alt="Icon of the Trinity with three angels seated around a table."
          priority
        />
        <Censer light={light} />
      </div>
      {showScrollCue && (
        <div className="scroll-cue">
          Scroll
          <svg
            viewBox="0 0 36 45"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="arrow-gold"
                x1="8"
                y1="3"
                x2="26"
                y2="41"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#b58943" />
                <stop
                  offset=".36"
                  stopColor="#fff0ad"
                />
                <stop
                  offset=".64"
                  stopColor="#d0a651"
                />
                <stop
                  offset="1"
                  stopColor="#ffdda0"
                />
              </linearGradient>
            </defs>
            <path
              d="m18 1 3.1 5.7-2 3.5v25.5l8.7-7.3 2.6.9L18 43 5.6 29.3l2.6-.9 8.7 7.3V10.2l-2-3.5Z"
              fill="url(#arrow-gold)"
            />
          </svg>
        </div>
      )}
    </section>
  )
}
