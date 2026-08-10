import { useEffect, useRef } from "react"

interface PinInputProps {
  length?: number
  value: string
  onChange: (v: string) => void
  onSubmit?: () => void
  autoFocus?: boolean
  error?: boolean
}

/**
 * Custom PIN input rendered as masked boxes.
 * Uses a hidden type="text" field (not type="password") with autoComplete="off"
 * and a name that does not match password heuristics, so browsers and password
 * managers have no signal to offer saving this value.
 */
export function PinInput({ length = 4, value, onChange, onSubmit, autoFocus, error }: PinInputProps) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [autoFocus])

  const digits = Array.from({ length }, (_, i) => value[i] ?? "")

  return (
    <div className="relative">
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-lpignore="true"
        data-1p-ignore="true"
        name="lab-staff-access-code"
        maxLength={length}
        value={value}
        onChange={(e) => {
          const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, length)
          onChange(digitsOnly)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSubmit?.()
        }}
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        aria-label="Personal PIN"
      />
      <div className="flex justify-center gap-3" aria-hidden="true">
        {digits.map((d, i) => (
          <div
            key={i}
            className={`flex h-12 w-10 items-center justify-center rounded-sm border text-lg font-medium ${
              error ? "border-registrar bg-registrar/5" : "border-hairline-strong bg-card"
            } ${value.length === i ? "ring-2 ring-registrar/25" : ""}`}
          >
            {d ? <span className="mt-0.5 block h-2.5 w-2.5 rounded-full bg-ink" /> : null}
          </div>
        ))}
      </div>
    </div>
  )
}
