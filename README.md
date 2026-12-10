# Christmas by Candlelight

An interactive Orthodox Christmas card built with React, TypeScript, Vite, and GSAP ScrollTrigger.

## Open the project in VS Code

Use Node.js 22.12 or later. Open the project folder in VS Code and run these commands in the terminal.

```sh
npm ci
npm run dev
```

Open the local address that Vite displays. Scroll with your mouse, touchscreen, or keyboard to follow the story.

## Write your Christmas greetings

Edit the three strings in `src/content/messages.ts`. Each key corresponds to one scene. The greetings are rendered as HTML text in Alegreya Medium. Change `messageLanguage` from `la` to `en` when you add English greetings.

Link directly to a scene with `#annunciation`, `#visitation`, or `#nativity`.

## Animation and lighting

`src/animation/scenes.ts` controls the figures and the timing of each greeting. Durations are fractions of each scene’s scroll distance. `src/style.css` controls layout, typography, paper, and gilding. `src/components/Candlelight.tsx` uses the pointer or touch location to position the light on each visible surface. The greetings appear centered over the icons. With reduced motion, the greetings appear immediately and the 3D animations hold still.

## 3D censer

The opening scene renders `public/art/censer.glb` with Three.js. Edit the swing and smoke in `src/components/Censer.tsx`. The model responds to the pointer-controlled light in both lighting modes. With reduced motion, the model and smoke hold still. If WebGL or model loading fails, the scene shows `public/art/censer-still.webp`.

## 3D candle stand

The Nativity scene renders `public/art/orthodox-candle-stand.glb` with its embedded `CandleFlicker` animation. Adjust framing and lighting in `src/components/CandleStand.tsx`. The model loads when the stand enters view, and `public/art/candles-still.webp` serves as the fallback.

## Build for the web

```sh
npm run build
npm run preview
```

Upload the contents of `dist/` to your web host after building.
