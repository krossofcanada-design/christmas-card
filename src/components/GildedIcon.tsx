import type { CSSProperties, ReactNode } from 'react'

type Props = {
  className: string
  file: string
  alt?: string
  priority?: boolean
  children?: ReactNode
}

export default function GildedIcon({
  className,
  file,
  alt = '',
  priority = false,
  children,
}: Props) {
  const mask = {
    '--gold-mask': `url("./art/${file}-gold.png")`,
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
    </div>
  )
}
