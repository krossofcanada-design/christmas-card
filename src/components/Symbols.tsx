export function Star({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m20 1 2.2 13.4L31 8.8l-5.5 9L39 20l-13.5 2.2 5.5 9-8.8-5.6L20 39l-2.2-13.4L9 31.2l5.5-9L1 20l13.5-2.2L9 8.8l8.8 5.6z"
        fill="currentColor"
      />
      <path
        d="m20 7 1.2 11.8L33 20l-11.8 1.2L20 33l-1.2-11.8L7 20l11.8-1.2z"
        fill="#f3e5c4"
      />
      <circle
        cx="20"
        cy="20"
        r="2.1"
        fill="currentColor"
      />
    </svg>
  )
}
