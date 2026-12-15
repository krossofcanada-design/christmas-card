export const scenes = [
  {
    id: 'annunciation',
    title: 'The Annunciation',
    art: 'The angel Gabriel appears to Mary, the Mother of God.',
    verse: [
      '“That holy thing which',
      'shall be born of thee',
      'shall be called the',
      'Son of God.”',
    ],
    citation: 'St. Luke 1:35b',
  },
  {
    id: 'visitation',
    title: 'The Visitation',
    art: 'Mary and Elizabeth reach out to each other.',
    verse: [
      '“Blessèd art thou',
      'among women, and',
      'blessèd is the fruit',
      'of thy womb.”',
    ],
    citation: 'St. Luke 1:42',
  },
  {
    id: 'nativity',
    title: 'The Nativity of Our Lord',
    art: 'A star and an angel above the Nativity icon, with lit candles in front.',
    verse: [
      '“And the Word was',
      'made flesh, and',
      'dwelt among us.”',
    ],
    citation: 'St. John 1:14a',
  },
] as const
export type SceneInfo = (typeof scenes)[number]
