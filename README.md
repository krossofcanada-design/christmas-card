# Christmas by Candlelight

An interactive Orthodox Christmas card built with React, TypeScript, and Vite. GSAP SplitText and ScrollTrigger reveal the words as the reader scrolls. Three.js renders the censer and candle stand, while a moving candlelight effect illuminates the icons.

## The mystery of the Nativity/Christmas

The card opens with an icon of the Holy Trinity. The Child born in Bethlehem is the eternal Son of God, through whom all things were made. At the Annunciation, Mary freely receives the angel’s word, and the Son takes flesh from her. At the Visitation, John leaps for joy in Elizabeth’s womb at the sound of Mary’s greeting. The Nativity brings us face to face with the mystery of the Incarnation. The One who holds all creation in being is held in His mother’s arms.

## Run locally

Use Node.js 22.12 or later and npm. Open the project folder in VS Code or a terminal and run the following commands.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Scroll with a mouse, touchscreen, or keyboard. Move the pointer or drag a finger to guide the candlelight. Once you scroll down, **Back to top** returns to the opening icon from anywhere in the card.

## Edit the messages

[Messages](src/content/messages.ts) contains four English text entries across three scenes. Each entry creates a separate reading stop. Append the fragment in the last column to the card’s URL to open a scene directly.

| Scene | Reading stops | URL fragment |
| --- | --- | --- |
| Annunciation | Luke 1:38 and a reflection together | `#annunciation` |
| Visitation | Luke 1:44 first, then a reflection at a second stop | `#visitation` |
| Nativity | John 1:14 and a reflection together | `#nativity` |

The Scripture excerpts use the King James Version (KJV). To start a new paragraph within the same stop, type `\n` inside the string. For example, the Annunciation message uses `(KJV)\nThe Word`. Each paragraph wraps independently and the two scroll together.

To add a stop, add a string to the scene’s array and position its numbered `.message-slot` in [the stylesheet](src/style.css). The two Visitation slots show how to give each stop a different position. Update `messageLanguage` if you translate the messages. The page language, browser title, and description are in [index.html](index.html).

## Reading and accessibility

The artwork moves slowly as each message appears. The first line appears in the center, two lines share the space evenly, and a third fills the box. Each subsequent line moves the text up one row. Scrolling backward reverses the sequence.

To restore the previous behavior, change either switch at the top of [scenes.ts](src/animation/scenes.ts) and run `npm run build` again.

- Set `smoothTouchMessages` to `false` to restore the earlier pauses on touch devices. The final phone message keeps its smooth movement.
- Set `smoothDesktopMessages` to `false` to restore the pauses for mouse and trackpad users.

With reduced motion enabled, the full messages appear without the three-line limit or scroll pauses. The censer swing, smoke, and candle flicker stay still. Check longer edits at narrow screen widths in both motion settings to make sure the text fits the artwork.

## Artwork and animation

- [Scene definitions](src/content/scenes.ts) set the order and image descriptions. [Opening](src/components/Opening.tsx) and [Scene](src/components/Scene.tsx) assemble the artwork from `public/art/`.
- [Reading stops](src/animation/scenes.ts) measure the wrapped lines and control reveal timing and reading time. [App](src/App.tsx) handles scene links, the opening scroll cue, and the return button.
- [Styles](src/style.css) control layout, Alegreya typography, paper texture, and gilding. [Candlelight](src/components/Candlelight.tsx) tracks pointer and touch input.
- [Censer](src/components/Censer.tsx) controls the swing and smoke of `censer.glb`. Its fallback is `censer-still.webp`.
- [Candle stand](src/components/CandleStand.tsx) loads `orthodox-candle-stand.glb` when the stand comes into view. [Flame animation](src/animation/flame.ts) supplies the flicker. The fallback is `candles-still.webp`.

The seven shortest candles start lit. Click or tap an unlit wick, or focus it with Tab and press Enter or Space. Candles stay lit until the page reloads. To restore the fully lit stand, set `interactiveCandles` to `false` in [CandleStand.tsx](src/components/CandleStand.tsx).

Both 3D components keep their still images visible if WebGL or model loading fails.

## Build and publish

```sh
npm run build
npm run preview
```

The build runs TypeScript checks and generates the static site in `dist/`. Open the preview URL to check the production build. Test the scene links, forward and reverse scrolling, and **Back to top**. Upload the contents of `dist/` together, preserving the `assets/` and `art/` directories. [Vite](vite.config.ts) uses relative asset paths so the card can also be hosted in a subdirectory.
