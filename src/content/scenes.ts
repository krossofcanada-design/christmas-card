export const scenes = [
  {
    id: 'annunciation', title: 'The Annunciation',
    art: 'The angel Gabriel appears to Mary, the Mother of God.',
  },
  { id: 'visitation', title: 'The Visitation', art: 'Mary and Elizabeth reach out to each other.' },
  {
    id: 'nativity', title: 'The Nativity of Our Lord',
    art: 'A star and an angel above the Nativity icon, with lit candles in front.',
  },
] as const
export type SceneInfo = (typeof scenes)[number]
