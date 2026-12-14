export const scenes = [
  {
    id: 'annunciation',
    art: 'The angel Gabriel appears to Mary, the Mother of God.',
  },
  { id: 'visitation', art: 'Mary and Elizabeth reach out to each other.' },
  {
    id: 'nativity',
    art: 'A star and an angel above the Nativity icon, with lit candles in front.',
  },
] as const
export type SceneInfo = (typeof scenes)[number]
