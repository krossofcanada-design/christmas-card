import { useEffect, useRef, useState } from 'react'

export default function DecorativeVideo({
  name,
}: {
  name: 'censer' | 'candles'
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const video = ref.current!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    function synchronize() {
      if (visible && !motion.matches && !document.hidden) {
        video.play().catch(() => setReady(false))
      } else {
        video.pause()
        setReady(false)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      synchronize()
    })
    observer.observe(video)
    motion.addEventListener('change', synchronize)
    document.addEventListener('visibilitychange', synchronize)
    return () => {
      observer.disconnect()
      video.pause()
      motion.removeEventListener('change', synchronize)
      document.removeEventListener('visibilitychange', synchronize)
    }
  }, [])
  return (
    <div
      className={'movie ' + name}
      aria-hidden="true"
    >
      <img
        src={'./art/' + name + '-still.webp'}
        alt=""
      />
      <video
        ref={ref}
        className={ready ? 'playing' : ''}
        muted
        loop
        playsInline
        preload="none"
        onPlaying={() => setReady(true)}
        onError={() => setReady(false)}
        src={'./art/' + name + '.webm'}
      />
    </div>
  )
}
