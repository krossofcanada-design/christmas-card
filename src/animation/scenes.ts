import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SceneInfo } from '../content/scenes'

// Register the GSAP plugin that links animation progress to scrolling.
gsap.registerPlugin(ScrollTrigger)

// `section` is the scene's HTML element. `id` tells us which artwork to animate.
export function setupScene(section: HTMLElement, id: SceneInfo['id']) {
  // Set up the timeline only when the visitor allows motion. GSAP watches
  // this preference and reverts the animation if reduced motion is enabled.
  const media = gsap.matchMedia()
  media.add(
    '(prefers-reduced-motion: no-preference)',
    () => {
      const stage = section.querySelector<HTMLElement>('.stage')!
      const timeline = gsap.timeline({
        // `power1.inOut` starts and ends gently. Try `none` for an even rate.
        defaults: { ease: 'power1.inOut' },
        scrollTrigger: {
          // The section defines the scroll range. Its inner stage stays visible
          // while the visitor scrolls through that range.
          trigger: section,
          pin: stage,
          // The section's CSS height already provides the scrolling space.
          pinSpacing: false,
          // Each pair is an edge of the section followed by an edge of the viewport.
          // Start when the tops meet and finish when the bottoms meet.
          start: 'top top',
          end: 'bottom bottom',
          // Tie progress directly to the scroll position. Scrolling back plays
          // the sequence in reverse. A number like 0.3 adds a brief catch-up.
          scrub: true,
          // Recalculate the animation's starting values on a ScrollTrigger refresh.
          invalidateOnRefresh: true,
        },
      })
      // Look up each layer by its CSS selector inside this scene.
      const layer = (selector: string) =>
        section.querySelector<HTMLElement>(selector)!

      // `.from()` animates from the properties you give it to the layer's
      // normal appearance. Opacity ranges from 0 (invisible) to 1 (opaque).
      // `xPercent` uses the layer's own width, and `yPercent` uses its height.
      // Negative values start left or above. Positive values start right or below.
      // Try changing -12 to -20 for a larger movement in the same direction.
      // `at` places the animation on the timeline. Raising it makes the layer
      // enter later. Pass a `duration` in `vars` to override the default 0.42.
      // ScrollTrigger fits the whole timeline to the scene's scroll range, so
      // these values are relative timings. Extending the end can shift when
      // earlier animations appear in the scroll range.
      const from = (selector: string, vars: gsap.TweenVars, at = 0) =>
        timeline.from(layer(selector), { duration: 0.42, ...vars }, at)
      if (id === 'annunciation') {
        // Both figures start together at 0. The tree starts slightly later.
        from('.gabriel', { opacity: 0, xPercent: -12 })
        from('.mary', { opacity: 0, xPercent: 12 })
        from('.tree', { opacity: 0, yPercent: -12 }, 0.03)
      } else if (id === 'visitation') {
        from('.visitation-mary', { opacity: 0, xPercent: -12 })
        from('.elizabeth', { opacity: 0, xPercent: 12 })
      } else {
        // Stagger the Nativity layers by giving each a different start position.
        from('.bethlehem-star', { opacity: 0, yPercent: 12, duration: 0.53 })
        from(
          '.nativity-angel',
          { opacity: 0, xPercent: 10, yPercent: -12, duration: 0.62 },
          0.04
        )
        from('.candles', { opacity: 0, duration: 0.34 }, 0.43)
        from('.nativity', { '--stand-glow-opacity': 0, duration: 0.34 }, 0.43)
      }
      const last = id === 'nativity'
      // `.fromTo()` sets both ends explicitly. Here the greeting fades from
      // invisible to opaque. `last ? a : b` picks `a` for Nativity and `b`
      // for the other scenes. Adjust the duration to change the fade length
      // or the final argument to change when the fade starts.
      timeline.fromTo(
        layer('.message-slot'),
        { opacity: 0 },
        { opacity: 1, duration: last ? 0.22 : 0.14 },
        last ? 0.78 : 0.45
      )
      if (!last) {
        // `.to()` fades from the greeting's current opacity to 0. The final
        // greeting stays visible because it skips this fade-out.
        timeline.to(
          layer('.message-slot'),
          { opacity: 0, duration: 0.12 },
          0.88
        )
      }
    },
    section // Limit GSAP's selector scope to this scene.
  )
  // React calls this cleanup when the scene unmounts. It removes the pin and
  // timeline and restores the styles GSAP changed.
  return () => media.revert()
}
