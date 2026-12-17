export const scenes = [
  {
    id: 'annunciation',
    title: 'The Annunciation',
    art: 'The angel Gabriel raises a hand in greeting as Mary bows her head. Gabriel is adapted from “Angel,” attributed to Merab Abramishvili. Mary comes from a contemporary Byzantine-style icon of the Annunciation by an unidentified iconographer.',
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
    art: 'Mary and Elizabeth reach toward each other. The unborn Christ is visible in Mary’s womb. Both figures come from an icon with the Polish inscription “Nawiedzenie” (The Visitation). The iconographer is unknown.',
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
    art: 'The swaddled Christ child lies in a manger beside Mary and Joseph. The Holy Family comes from a red and black illustration titled in Spanish “Natividad del Señor” (The Nativity of the Lord). The illustrator is unknown. Above them, a golden angel sounds a trumpet. The angel is adapted from George Kamper’s photograph of Archangel Gabriel, an 1840 weathervane by Gould and Hazlett.',
    verse: [
      '“And the Word was',
      'made flesh, and',
      'dwelt among us.”',
    ],
    citation: 'St. John 1:14a',
  },
] as const
export type SceneInfo = (typeof scenes)[number]
