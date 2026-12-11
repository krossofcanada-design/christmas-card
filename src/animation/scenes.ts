import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SceneInfo } from '../content/scenes'

// Register the GSAP plugin that links animation progress to scrolling.
gsap.registerPlugin(ScrollTrigger)

const compactAnnunciationMessageEnd = 1.15
const compactAnnunciationScrollDuration = 1.63
const compactAnnunciationSettle = 0.86

function annunciationCenterOffset(gabriel: HTMLElement, mary: HTMLElement) {
  const top = Math.min(gabriel.offsetTop, mary.offsetTop)
  const bottom = Math.max(
    gabriel.offsetTop + gabriel.offsetHeight,
    mary.offsetTop + mary.offsetHeight
  )
  return (window.innerHeight - top - bottom) / 2
}

function visitationHandoff(annunciation: Element, visitation: Element, centered = false) {
  const gabriel = annunciation.querySelector<HTMLElement>('.gabriel')!
  const mary = visitation.querySelector<HTMLElement>('.visitation-mary')!
  const elizabeth = visitation.querySelector<HTMLElement>('.elizabeth')!
  const overlap = -parseFloat(getComputedStyle(annunciation).marginTop)
  const gap = gabriel.offsetTop - overlap
  const centerOffset = centered
    ? annunciationCenterOffset(gabriel, annunciation.querySelector<HTMLElement>('.mary')!)
    : 0
  const cousinTop = gabriel.offsetTop + gabriel.offsetHeight + gap + centerOffset
  const stageOffset = Math.max(0, cousinTop
    - Math.min(mary.offsetTop, elizabeth.offsetTop))
  const start = visitation.getBoundingClientRect().top + window.scrollY - stageOffset
  const meet = start + window.innerHeight * 1.5
  const lift = Math.max(0, cousinTop - window.innerHeight * 0.72)
  const depart = meet + window.innerHeight * 0.3
  const release = depart + (stageOffset - lift) * 4.5
  return { start, meet, depart, release, stageOffset, lift }
}

function moveVisitationStack(
  targets: HTMLElement[],
  handoff: () => ReturnType<typeof visitationHandoff>,
  property: 'y' | 'top' = 'y'
) {
  // Tall artwork can put the cousins below the fold. Lift all three panels by
  // the same amount during their entrance, preserving both gaps.
  gsap.to(targets, {
    [property]: () => -handoff().lift,
    ease: 'sine.inOut',
    scrollTrigger: {
      start: () => handoff().start,
      end: () => handoff().start + window.innerHeight * 0.48,
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
  gsap.fromTo(targets, { [property]: () => -handoff().lift }, {
    [property]: () => -handoff().stageOffset,
    ease: 'sine.inOut',
    immediateRender: false,
    scrollTrigger: {
      start: () => handoff().depart,
      end: () => handoff().release,
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
}

// `section` is the scene's HTML element. `id` tells us which artwork to animate.
export function setupScene(section: HTMLElement, id: SceneInfo['id']) {
  // Set up the timeline only when the visitor allows motion. GSAP watches
  // this preference and reverts the animation if reduced motion is enabled.
  const media = gsap.matchMedia()
  const annunciation = id === 'annunciation'
  media.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 900px) and (orientation: landscape) and (hover: hover) and (pointer: fine)',
      phone: '(width < 768px), (width < 900px) and (max-aspect-ratio: 3/5), (width <= 960px) and (max-height: 570px) and (pointer: coarse)',
    },
    ({ conditions }) => {
      if (!conditions?.motion) return
      const compactAnnunciation = annunciation && !conditions.desktop
      const phoneAnnunciation = compactAnnunciation && conditions.phone
      const compactVisitation = id === 'visitation' && !conditions.desktop
      const hold = compactAnnunciation ? 0.23 : 0
      const annunciationMessageStart = 0.82 + hold
      const scrub = compactAnnunciation || compactVisitation ? 1.45 : 0.85
      const stage = section.querySelector<HTMLElement>('.stage')!
      const previous = compactVisitation ? section.previousElementSibling : null
      const next = compactAnnunciation ? section.nextElementSibling : null
      const handoff = previous?.classList.contains('scene-annunciation')
        ? () => visitationHandoff(previous, section, conditions.phone)
        : undefined
      const timeline = gsap.timeline({
        // `power1.inOut` starts and ends gently. Try `none` for an even rate.
        defaults: { ease: 'power1.inOut' },
        scrollTrigger: {
          // The section defines the scroll range. Its inner stage stays visible
          // while the visitor scrolls through that range.
          trigger: section,
          pin: !compactAnnunciation && !handoff ? stage : false,
          // The section's CSS height already provides the scrolling space.
          pinSpacing: false,
          // Each pair is an edge of the section followed by an edge of the viewport.
          // Start when the tops meet and finish when the bottoms meet.
          start: handoff ? () => handoff().release + window.innerHeight * 0.22 : 'top top',
          end: compactAnnunciation
            ? () => '+=' + (section.offsetHeight - window.innerHeight)
              * (compactAnnunciationMessageEnd / compactAnnunciationScrollDuration)
            : 'bottom bottom',
          // Soften scroll jumps in the Annunciation with a gradual catch-up.
          // Scrolling back still plays the sequence in reverse.
          scrub: !phoneAnnunciation && (annunciation || compactVisitation) ? scrub : true,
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
      if (annunciation) {
        if (!compactAnnunciation) {
          from('.mary', { xPercent: 4, yPercent: 16, duration: 0.7 }, 0.04)
        }
        from('.tree', { opacity: 0, yPercent: 8, duration: 0.46 }, 0.14)
      } else if (id === 'visitation') {
        if (!compactVisitation) {
          from('.visitation-mary', { opacity: 0, xPercent: -12 })
          from('.elizabeth', { opacity: 0, xPercent: 12 })
        }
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
        { opacity: 1, duration: annunciation ? 0.1 : last ? 0.22 : 0.14 },
        annunciation ? annunciationMessageStart : last ? 0.78 : handoff ? 0 : 0.45
      )
      if (!last && !compactAnnunciation) {
        // `.to()` fades from the greeting's current opacity to 0. The final
        // greeting stays visible because it skips this fade-out.
        timeline.to(
          layer('.message-slot'),
          { opacity: 0, duration: annunciation ? 0.08 : 0.12 },
          annunciation ? 1.22 : 0.88
        )
      }
      if (annunciation) {
        const gabriel = layer('.gabriel')
        const pin = timeline.scrollTrigger!
        const wingTop = () => parseFloat(getComputedStyle(section).marginTop) * 0.65
          - gabriel.offsetHeight * 0.08
        const entranceStart = () => Math.max(0, pin.start + wingTop() - window.innerHeight + 12)
        const pinnedTime = (time: number) => pin.start + (pin.end - pin.start) * (time / timeline.duration())

        pin.refresh()
        const mary = layer('.mary')
        const gabrielX = () => -stage.getBoundingClientRect().left - gabriel.offsetLeft - gabriel.offsetWidth / 2
        if (compactAnnunciation) {
          const trinity = section.previousElementSibling?.querySelector<HTMLElement>('.cover-art')
          const panels = trinity ? [stage, trinity] : [stage]
          const settle = () => pinnedTime(compactAnnunciationSettle)
          const nextHandoff = next?.classList.contains('scene-visitation')
            ? () => visitationHandoff(section, next, phoneAnnunciation)
            : undefined
          if (phoneAnnunciation) {
            const field = layer('.icon-field')
            const trinityIcon = trinity?.querySelector<HTMLElement>('.trinity')
            const trinityLayers = trinity
              ? Array.from(trinity.querySelectorAll<HTMLElement>('.trinity, .censer'))
              : []
            const meet = () => pinnedTime(0.75)
            const stageTop = () => pin.start - entranceStart()
            const alignment = () => annunciationCenterOffset(gabriel, mary) - stageTop()
            const release = () => nextHandoff?.().release ?? pin.end
            ScrollTrigger.create({
              trigger: section,
              pin: stage,
              pinSpacing: false,
              start: entranceStart,
              end: release,
            })
            const entrance = gsap.timeline({
              defaults: { ease: 'sine.inOut', duration: 1 },
              scrollTrigger: {
                trigger: section,
                start: entranceStart,
                end: meet,
                scrub: true,
                invalidateOnRefresh: true,
              },
            })
            // The stage pins below the viewport top so Gabriel can keep his
            // opening position. Align the assembled artwork within that stage.
            const alignedMargin = { marginTop: alignment }
            entrance.fromTo([field, layer('.message-slot')], alignedMargin, alignedMargin, 0)
            gsap.set(field, { clipPath: 'inset(-200vh 0)' })
            if (trinity && trinityIcon) {
              ScrollTrigger.create({
                trigger: section,
                pin: trinity,
                pinSpacing: false,
                start: entranceStart,
                end: release,
              })
              // Animate the artwork inside the pinned cover from its original
              // position to the point where only the bottom quarter shows.
              entrance.fromTo(
                trinityLayers,
                { '--trinity-drift': '0px' },
                {
                  '--trinity-drift': () => `${entranceStart() - trinityIcon.offsetHeight * 0.75}px`,
                  ease: 'none',
                },
                0
              )
            }
            entrance.from(gabriel, {
              x: gabrielX,
              y: () => Math.min(0, wingTop() + stageTop()) - gabriel.offsetTop - alignment(),
            }, 0)
            entrance.from(mary, {
              x: () => stage.clientWidth - mary.offsetLeft,
              y: () => Math.max(0, window.innerHeight * 0.08 - entranceStart())
                - stageTop() - alignment() - mary.offsetTop,
            }, 0)
            if (nextHandoff) {
              moveVisitationStack([field, layer('.message-slot')], nextHandoff)
              if (trinityLayers.length) {
                // Keep the handoff independent of the CSS entrance translate.
                gsap.set(trinityLayers, { top: 0 })
                moveVisitationStack(trinityLayers, nextHandoff, 'top')
              }
            }
            return
          }
          const origin = () => `${entranceStart() - pin.start}px`

          // Cancel page movement through the entrance. Both panels switch to
          // fixed positioning at the same scroll point, at the same coordinates.
          gsap.fromTo(panels, {
            '--annunciation-origin': origin,
            '--annunciation-page-travel': '0px',
          }, {
            '--annunciation-origin': origin,
            '--annunciation-page-travel': () => `${settle() - entranceStart()}px`,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: entranceStart,
              end: settle,
              scrub: true,
              invalidateOnRefresh: true,
            },
          })
          for (const panel of panels) {
            ScrollTrigger.create({
              trigger: section,
              pin: panel,
              pinSpacing: false,
              start: settle,
              end: () => nextHandoff?.().release ?? pin.end,
            })
          }

          const entrance = gsap.timeline({
            defaults: { ease: 'sine.inOut', duration: 1 },
            scrollTrigger: {
              trigger: section,
              start: entranceStart,
              end: settle,
              scrub,
              invalidateOnRefresh: true,
            },
          })
          if (trinity) entrance.to(trinity, { '--trinity-drift': origin }, 0)
          entrance.from(gabriel, {
            x: gabrielX,
            y: () => Math.min(0, wingTop() + pin.start - entranceStart()) - gabriel.offsetTop,
          }, 0)
          entrance.from(mary, {
            x: () => stage.clientWidth - mary.offsetLeft - mary.offsetWidth * 0.43,
            yPercent: 7,
          }, 0)
          entrance.from(mary, { opacity: 0, duration: 0.32, ease: 'sine.out' }, 0)

          if (nextHandoff) {
            moveVisitationStack([
              layer('.icon-field'),
              layer('.message-slot'),
              ...(trinity ? Array.from(trinity.querySelectorAll<HTMLElement>('.trinity, .censer')) : []),
            ], nextHandoff)
          }
        } else {
          gsap.from(gabriel, {
            x: gabrielX,
            y: () => wingTop() - gabriel.offsetTop,
            ease: 'sine.out',
            scrollTrigger: {
              trigger: section,
              start: entranceStart,
              end: () => pinnedTime(0.68),
              scrub,
              invalidateOnRefresh: true,
            },
          })
          gsap.from(mary, {
            opacity: 0,
            ease: 'sine.out',
            scrollTrigger: {
              trigger: section,
              start: entranceStart,
              end: () => pinnedTime(0.2),
              scrub,
            },
          })
        }
      } else if (handoff) {
        ScrollTrigger.create({
          trigger: section,
          pin: stage,
          pinSpacing: false,
          start: () => handoff().start,
          end: 'bottom bottom',
        })
        const entrance = gsap.timeline({
          defaults: { ease: 'sine.inOut' },
          scrollTrigger: {
            trigger: section,
            start: () => handoff().start,
            end: () => handoff().meet,
            scrub,
          },
        })
        entrance.from(layer('.visitation-mary'), { opacity: 0, xPercent: -42, yPercent: -9, duration: 1 }, 0)
        entrance.from(layer('.elizabeth'), { opacity: 0, xPercent: 42, yPercent: 9, duration: 1 }, 0)
        entrance.from(section.querySelectorAll('.flower-left, .flower-right'), {
          opacity: 0,
          duration: 0.75,
        }, 0.25)
        moveVisitationStack([layer('.icon-field'), layer('.message-slot')], handoff)
      }
    },
    section // Limit GSAP's selector scope to this scene.
  )
  // React calls this cleanup when the scene unmounts. It removes the pin and
  // timeline and restores the styles GSAP changed.
  return () => media.revert()
}
