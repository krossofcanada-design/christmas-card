import off from './brass-switch-off.webp'
import on from './brass-switch-on.webp'
import './brass-switch.css'

type Props = {
  light: boolean
  toggleLight: () => void
}

export default function BrassSwitch({ light, toggleLight }: Props) {
  return (
    <button
      type="button"
      className="brass-switch"
      role="switch"
      aria-label="Background light"
      aria-checked={light}
      onClick={toggleLight}
    >
      <img
        src={off}
        alt=""
        draggable={false}
      />
      <img
        src={on}
        alt=""
        draggable={false}
      />
    </button>
  )
}
