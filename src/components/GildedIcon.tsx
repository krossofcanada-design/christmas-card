import type { CSSProperties, ReactNode } from 'react'

type Props = {
  className: string
  file: string
  alt?: string
  priority?: boolean
  goldMask?: string
  children?: ReactNode
}

const haloArtwork = new Set([
  'trinity',
  'gabriel',
  'mary',
  'visitation-mary',
  'elizabeth',
  'nativity',
  'nativity-angel',
])

export default function GildedIcon({
  className,
  file,
  alt = '',
  priority = false,
  goldMask = `${file}-gold.png`,
  children,
}: Props) {
  const hasHalo = haloArtwork.has(file)
  const mask = {
    '--gold-mask': `url("./art/${goldMask}")`,
    ...(hasHalo && { '--halo-mask': `url("./art/${file}-halo.png")` }),
  } as CSSProperties
  return (
    <div
      className={`gilded-icon ${className}`}
      style={mask}
    >
      <img
        src={`./art/${file}.webp`}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
      />
      {children}
      {hasHalo && <span className="icon-halo-glow" aria-hidden="true" />}
    </div>
  )
}
