// Keep the render loops alive across setting changes so lit wicks survive.
class Preference extends EventTarget {
  matches: boolean

  constructor(private key: string, defaultValue: boolean) {
    super()
    this.matches = defaultValue
    try {
      const saved = localStorage.getItem(key)
      if (saved === 'true' || saved === 'false') this.matches = saved === 'true'
    } catch {
      // Storage can be blocked in private browsing.
    }
  }

  subscribe = (notify: () => void) => {
    this.addEventListener('change', notify)
    return () => this.removeEventListener('change', notify)
  }

  snapshot = () => this.matches

  toggle = () => {
    this.matches = !this.matches
    try {
      localStorage.setItem(this.key, String(this.matches))
    } catch {
      // Keep the current session usable without persistence.
    }
    this.dispatchEvent(new Event('change'))
  }
}

export const reducedMotion = new Preference('card.reducedMotion', false)
export const candlelight = new Preference('card.candlelight.v2', true)
