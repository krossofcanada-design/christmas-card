import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { candlelight, reducedMotion } from '../display'

function Switch({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={toggle}>
      {label}
      <span aria-hidden="true">{on ? 'On' : 'Off'}</span>
    </button>
  )
}

export default function Display() {
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const reduced = useSyncExternalStore(reducedMotion.subscribe, reducedMotion.snapshot)
  const light = useSyncExternalStore(candlelight.subscribe, candlelight.snapshot)

  useEffect(() => {
    if (!open) return
    function outside(event: Event) {
      if (!panel.current?.contains(event.target as Node)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div className="display" ref={panel}>
      <button type="button" className="display-trigger" ref={trigger}
        aria-expanded={open} aria-controls="display-options" onClick={() => setOpen(!open)}>
        <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M1 5h4m4 0h10M1 15h10m4 0h4" />
          <circle cx="7" cy="5" r="2" /><circle cx="13" cy="15" r="2" />
        </svg>
        Display
      </button>
      <div id="display-options" hidden={!open}>
        <Switch label="Reduced Motion" on={reduced} toggle={reducedMotion.toggle} />
        <Switch label="Candlelight" on={light} toggle={candlelight.toggle} />
        <p>{light ? 'Move the light to reveal the text.' : 'Titles and verses stay visible.'}</p>
      </div>
    </div>
  )
}
