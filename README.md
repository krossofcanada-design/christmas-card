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
| Tab or Shift + Tab | Move forward or backward through the controls. Tab skips the individual candles. |
| Escape | Exit flame mode and resume scrolling with the arrow keys. |

Activating **Back to top** with Enter restores flame control at the opening when available. The next Tab moves to **Display**.

### Light a candle

Seven of the 33 candles start lit. Pause the mouse pointer or keyboard flame over an unlit wick for 300 milliseconds to light it without changing focus. You can also click or tap a wick. Scrolling past the candles leaves them unchanged. The card announces each newly lit candle to screen readers. Candles stay lit until you reload the page.

### Display options

Open **Display** in the lower left. Click outside or press Escape to close it. The card remembers both settings locally when browser storage is available.

- **Reduced Motion** starts off, even if the device requests reduced motion. Switch it on to stop the censer, smoke, flicker and automatic light travel and use native scrolling.
- **Candlelight** starts on. Switch it off for even lighting with all titles and verses always visible. You can light individual candles in either mode.

With Candlelight on and a mouse or trackpad, the light stays at the cursor as you scroll. On touchscreens with Reduced Motion off, the light starts on the censer and follows the icons as you scroll in either direction. Tap or hold and drag to explore. Scrolling resumes the guided path. Reduced motion disables automatic travel.

The scene links are `#annunciation`, `#visitation` and `#nativity`.

## Known issue

On desktop, a horizontal band resembling television static may occasionally appear near the bottom of the screen. It spans the full width of the browser window and is about one-eighth of the window’s height. This is rare. The candlelight effect may be involved, but the cause is unconfirmed.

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
- [Styles](src/style.css) control layout, Alegreya typography, paper texture, and gilding. [Candlelight](src/components/Candlelight.tsx) tracks pointer and touch input. [Keyboard flame](src/animation/keyboardFlame.ts) handles keyboard navigation and hover timing. The censer and candle stand use [lightPointer.ts](src/animation/lightPointer.ts) to follow the light.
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

## AI collaboration log

This log summarizes the ten OpenAI Codex threads available in the local project history for 10–17 December 2026. Dates use Atlantic Standard Time (AST, UTC-4). The headings include the model identifiers recorded by Codex, and each entry uses the thread’s saved title.

The project author supplied artwork, models, visual references and attribution research, tested the card and made the design decisions. Codex assisted with implementation, troubleshooting, testing and documentation.

### 10 December 2026 — OpenAI Codex (`gpt-6.2-sol`)

**Update page text and flow** — We translated the interface and accessibility labels into English and connected the scenes with a continuous mosaic and borders. We tried different light switches, scroll cues and ways to frame the Trinity on wide screens.

**Enlarge desktop candle light** — We adjusted the reach and flicker of the light and tried a flame as the desktop cursor. Codex integrated the author’s 3D censer and candle stand in Three.js, replacing video loops with models that respond to the light.

### 11 December 2026 — OpenAI Codex (`gpt-6.2-sol`)

**Remove orange from cursor flame** — After experimenting with colour and opacity, we moved to a flame that bends with cursor movement. The stand’s 33 flames use the same drawing code. We also refined the gilded halos, censer embers and reflected light on the Nativity.

**Fix mobile Annunciation animation** — We tried different timings for Gabriel’s descent and Mary’s appearance, then chose one continuous illustrated composition. The figures stayed in place relative to one another as the page scrolled. At this stage, GSAP animated the messages.

### 12 December 2026 — OpenAI Codex (`gpt-6.2-sol`)

**Replace nativity angel artwork** — We replaced the trumpeting angel, adjusted the mountains and added a favicon. We experimented with GSAP SplitText and ScrollTrigger to reveal messages line by line, investigated shaking in pinned sections, added **Back to top** and removed unused artwork and videos.

### 13 December 2026 — OpenAI Codex (`gpt-6.3-astra`)

**Redesign back-to-top button** — We replaced the image button with a text control and tested message pacing on touchscreens. The candle stand became interactive, with the seven shortest candles already lit and the remaining 26 available to light. We also adjusted the touchscreen glow and flame flicker during zooming.

### 14 December 2026 — OpenAI Codex (`gpt-6.3-astra`)

**Fix missing gold effects in dist** — Codex corrected how the production build located the gold and halo masks. We shifted ScrollTrigger’s role from revealing messages to guiding the light across the icons on touchscreens. We replaced the longer messages with three scene titles, Scripture verses and citations, and embedded Old Newspaper Types as a web font.

### 15 December 2026 — OpenAI Codex (`gpt-6.3-astra`)

**Review code cleanup opportunities** — We removed unused code, shared light tracking between the 3D scenes and added Vitest and Playwright checks. Codex built a sharing preview from the author’s artwork. We added the **Display** panel and settled on Candlelight on and Reduced Motion off for first-time visitors.

### 16 December 2026 — OpenAI Codex (`gpt-6.3-astra`)

**Credit ALT text image sources** — Codex incorporated the author’s research into the accessible descriptions and artwork credits. We distinguished the Annunciation angel from the Nativity weathervane and marked uncertain attributions. Codex also added explanatory comments to the touchscreen lighting code.

### 17 December 2026 — OpenAI Codex (`gpt-6.3-astra`)

**Add keyboard card discovery** — We made it possible to explore the card and light candles with the keyboard. The session also covered the following changes.

- **Keyboard exploration.** We added a keyboard-controlled flame, scrolling while steering it, and hints that appear during keyboard use. After testing, we removed the separate candle selection step so visitors can light a wick by resting the flame over it.
- **Navigation and layout.** We fixed focus after **Back to top**, matched its appearance to **Display**, and corrected a clipped candle hint on narrow desktop windows.
- **Artwork.** Codex rendered transparent fallback images from the card’s 3D censer and candle stand, refreshed the sharing preview and checked the layouts with WebGL disabled.
- **Code review.** We removed unused code and consolidated pointer tracking and keyboard detection. We tried a shared scroll calculation that made GSAP redundant, then restored ScrollTrigger because exploring scroll-driven animation with GSAP was a central goal of the project.
- **Verification.** Codex ran TypeScript checks, unit tests and browser tests, including desktop and emulated phone screenshot comparisons, and rebuilt the production site. We documented the [rare desktop static](#known-issue) and left its cause open for future investigation.
