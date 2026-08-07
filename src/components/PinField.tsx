import { useEffect, useId, useRef, useState } from "react";

type PinFieldProps = {
  length?: number;
  value: string;
  onChange: (next: string) => void;
  onComplete?: (value: string) => void;
  label: string;
  autoFocus?: boolean;
  invalid?: boolean;
};

/**
 * A PIN entry that browsers and OS credential managers will not capture:
 * it is not a type="password" field, never sits inside a submitting <form>,
 * blocks paste, and its value is wiped when the component unmounts.
 */
export function PinField({
  length = 4,
  value,
  onChange,
  onComplete,
  label,
  autoFocus = true,
  invalid = false,
}: PinFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
    return () => {
      if (inputRef.current) inputRef.current.value = "";
    };
  }, [autoFocus]);

  useEffect(() => {
    if (value.length === length) onComplete?.(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, length]);

  const cells = Array.from({ length }, (_, i) => i);

  return (
    <div>
      <label htmlFor={id} className="label-caps block text-ink-soft">
        {label}
      </label>
      <div
        className="relative mt-3 flex gap-2.5"
        onClick={() => inputRef.current?.focus()}
        role="presentation"
      >
        <input
          ref={inputRef}
          id={id}
          type="text"
          name={`lm-transient-${id}`}
          inputMode="numeric"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          data-lpignore="true"
          data-1p-ignore="true"
          data-form-type="other"
          maxLength={length}
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPaste={(e) => e.preventDefault()}
          onCopy={(e) => e.preventDefault()}
          onChange={(e) =>
            onChange(e.target.value.replace(/\D/g, "").slice(0, length))
          }
          className="absolute inset-0 h-full w-full cursor-default opacity-0"
          aria-label={label}
        />
        {cells.map((i) => {
          const filled = i < value.length;
          const active = focused && i === value.length;
          return (
            <div
              key={i}
              aria-hidden="true"
              className={[
                "flex h-14 w-12 items-center justify-center rounded-[3px] border transition-colors duration-150",
                invalid
                  ? "border-clay bg-clay-wash"
                  : active
                    ? "border-ink bg-paper-deep"
                    : filled
                      ? "border-ink/45 bg-paper-deep"
                      : "border-line bg-paper-deep/40",
              ].join(" ")}
            >
              <span
                className={[
                  "h-2.5 w-2.5 rounded-full transition-transform duration-150",
                  filled ? "scale-100 bg-ink" : "scale-0 bg-ink",
                ].join(" ")}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
