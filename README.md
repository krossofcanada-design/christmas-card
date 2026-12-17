# Blessèd Nativity!

An interactive Orthodox Christmas card built with React, TypeScript, and Vite. GSAP ScrollTrigger guides the candlelight on touchscreens. Three.js renders the censer and candle stand, while a moving candlelight effect illuminates the icons.

## The mystery of the Nativity/Christmas

The card opens with an icon of the Holy Trinity. The Child born in Bethlehem is the eternal Son of God, through whom all things were made. At the Annunciation, Mary freely receives the angel’s word, and the Son takes flesh from her. At the Visitation, John leaps for joy in Elizabeth’s womb at the sound of Mary’s greeting. The Nativity brings us face to face with the mystery of the Incarnation. The One who holds all creation in being is held in His mother’s arms.

## Run locally

Use Node.js 22.12+ on the 22.x line or Node.js 24 LTS and npm. Open the project folder in VS Code or a terminal and run the following commands.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Scroll with a mouse, touchscreen, or keyboard. After you scroll down, **Back to top** rolls the card back to the opening icon. With Reduced Motion on, the return is immediate.

### Explore with the keyboard

On a laptop or desktop with Candlelight on, press **Tab** anywhere in the card to start moving the flame without losing your place. The first Tab after mouse or trackpad use also returns to the flame. Keyboard hints appear when you navigate with the keyboard and hide when you switch to a pointer or touch.

| Key | What it does |
| --- | --- |
| Arrow keys | Move the flame. Hold ↑ or ↓ at the screen edge to keep scrolling. |
| Shift + ↑ or ↓ | Scroll while keeping the flame in place. |
| Tab or Shift + Tab | Move forward or backward through the controls. The candle stand takes one Tab stop. |
| Arrow keys with a wick selected | Choose another unlit wick. |
| Enter or Space on a wick | Light the candle and select the nearest remaining wick. |
| Escape | Leave wick selection to explore freely. Press again to exit flame mode and scroll with the arrow keys. |

Activating **Back to top** with Enter restores flame control at the opening when available. The next Tab moves to **Display**.

### Light a candle

Seven of the 33 candles start lit. Pause the mouse pointer or keyboard flame over an unlit wick for 300 milliseconds to light it without changing focus. You can also click or tap a wick. Scrolling past the candles leaves them unchanged. The card announces each newly lit candle to screen readers. Candles stay lit until you reload the page.

### Display options

Open **Display** in the lower left. Click outside or press Escape to close it. The card remembers both settings locally when browser storage is available.

- **Reduced Motion** starts off, even if the device requests reduced motion. Switch it on to stop the censer, smoke, flicker and automatic light travel and use native scrolling.
- **Candlelight** starts on. Switch it off for even lighting with all titles and verses always visible. You can light individual candles in either mode.

With Candlelight on and a mouse or trackpad, the light stays at the cursor as you scroll. On touchscreens with Reduced Motion off, the light starts on the censer and follows the icons as you scroll in either direction. Tap or hold and drag to explore. Scrolling resumes the guided path. Reduced motion disables automatic travel.

The scene links are `#annunciation`, `#visitation` and `#nativity`.

## Artwork credits

The card combines details from several works. The credits below follow the project’s source notes. Unconfirmed artists are listed separately so that each credit applies only to the named detail.

| Card image | Source and attribution |
| --- | --- |
| Opening | [*The Holy Trinity* (Троица)](https://commons.wikimedia.org/wiki/File:Rublev_Troitsa.jpg), Andrei Rublev (Андрей Рублёв), early 15th century. |
| Annunciation — Archangel Gabriel (`gabriel.webp`) | *Angel*, attributed to Merab Abramishvili (1957–2006). Georgia, date unknown. Digital reproduction sourced via Pinterest. |
| Annunciation — Mary | Detail from a contemporary Byzantine-style *Annunciation*. The card adds an ornamental halo. Iconographer unconfirmed. |
| Visitation — Mary and Elizabeth | *Nawiedzenie* (*The Visitation*), an icon with Polish inscriptions. Iconographer unconfirmed. |
| Nativity — Holy Family | *Natividad del Señor* (*The Nativity of the Lord*). The card changes the illustration’s black outlines to gold. Illustrator unconfirmed. |
| Nativity — trumpeting angel (`nativity-angel.webp`) | [*Archangel Gabriel*](https://www.incollect.com/articles/american-weathervanes-the-art-of-the-winds) (figure 3), a weathervane by Gould and Hazlett, 1840, Charlestown, Massachusetts. Gold leaf on iron and copper. Collection of Kendra and Allan Daniel. [Photograph by George Kamper](https://cdn.incollect.com/sites/default/files/custom/Archangel-Gabriel.png). |

## Artwork and animation

- [Scene definitions](src/content/scenes.ts) set the order, titles, image descriptions, Scripture lines and citations. Each verse entry represents one printed line. [Opening](src/components/Opening.tsx) and [Scene](src/components/Scene.tsx) assemble the artwork from `public/art/`.
- [Scroll pacing](src/animation/pace.ts) defines the artwork speed and candlelight route. [Story light](src/animation/storyLight.ts) moves the light between those points as you scroll on touchscreens. [App](src/App.tsx) handles scene links, the opening scroll cue, and the return button.
- [Styles](src/style.css) control layout, Alegreya typography, paper texture, and gilding. [Candlelight](src/components/Candlelight.tsx) tracks pointer and touch input. [Keyboard flame](src/animation/keyboardFlame.ts) handles keyboard navigation, wick selection and hover timing. The censer and candle stand use [lightPointer.ts](src/animation/lightPointer.ts) to follow the light.
- [Censer](src/components/Censer.tsx) controls the swing and smoke of `censer.glb`. Its fallback is `censer-still.webp`.
- [Candle stand](src/components/CandleStand.tsx) loads `orthodox-candle-stand.glb` when the stand comes into view. [Flame animation](src/animation/flame.ts) supplies the flicker. The fallback is `candles-still.webp`.

To restore the fully lit stand, set `interactiveCandles` to `false` in [CandleStand.tsx](src/components/CandleStand.tsx).

Both 3D components show transparent WebP renders of the same models if WebGL or model loading fails. To refresh them after changing a model or its lighting, run `node scripts/fallbacks.mjs` with Chrome installed. The script uses the card’s reduced-motion poses and the initial seven lit candles. Run `node scripts/preview.mjs` to refresh the sharing image, then rebuild the site.

## Automated checks

Install Google Chrome and run `npm ci` once after checkout. Use Node 22.12+ on the 22.x line or Node 24 LTS. Playwright starts its own local Vite server on port 4179 and uses Chrome with a separate browser profile.

| Command | What it runs |
| --- | --- |
| `npm run check` | Type-check the tests, run all tests and build the card |
| `npm test` | All automated tests |
| `npm run test:unit` | Vitest checks for scrolling, flicker and light input |
| `npm run test:browser` | Playwright interactions and screenshot comparisons |
| `npm run test:ui` | Interactive Playwright test runner |
| `npm run test:visual` | Screenshot comparisons only |

The interaction tests exercise the live WebGL models. Visual checks use reduced motion and the card's fallback artwork to keep smoke and flames steady. They compare desktop (1024 × 800) and touch (390 × 844) views. Phone tests emulate touch in Chrome.

### Review a visual change

1. Run `npm run test:visual`. Inspect the expected, actual and difference images in `test-results/` before running another test.
2. If the new appearance is intentional, run `npm run test:update`. This replaces changed references and creates missing ones for the current platform. Review the PNG changes in `tests/browser/references/` before committing them. The initial references were captured on macOS (`darwin`). Other platforms need their own reviewed references. Chrome and system font changes can affect rendering.
3. Run `npm run check` again. Keep approved reference images in Git. Only publish `dist/`.

## Build and publish

```sh
npm run build
npm run preview
```

The build runs TypeScript checks and generates the static site in `dist/`. Git ignores this folder, so rebuild it after changing the source or public assets. Open the preview URL to check the production build. Test the scene links, forward and reverse scrolling, and **Back to top**. Upload the contents of `dist/` together, preserving the `assets/` and `art/` directories. [Vite](vite.config.ts) uses relative asset paths so the card can also be hosted in a subdirectory.

## Sharing preview

The Open Graph and Twitter Card tags in `index.html` point to `https://hcidesignstudio.com/preview.jpg`. Update the absolute URLs if the site moves. To revise the composition, edit `scripts/preview.html`, run `node scripts/preview.mjs` with Chrome installed, then rebuild. The 1200 × 630 JPEG in `public/` ships with the card.
