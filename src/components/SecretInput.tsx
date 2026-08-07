import { useEffect, useId, useRef } from "react";

type SecretInputProps = {
  value: string;
  onChange: (next: string) => void;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
  invalid?: boolean;
  onEnter?: () => void;
};

/**
 * A free-form secret field that is never offered to a password manager:
 * masking is done with CSS text-security instead of type="password".
 */
export function SecretInput({
  value,
  onChange,
  label,
  placeholder,
  autoFocus = false,
  invalid = false,
  onEnter,
}: SecretInputProps) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
    return () => {
      if (ref.current) ref.current.value = "";
    };
  }, [autoFocus]);

  return (
    <div>
      <label htmlFor={id} className="label-caps text-ink-soft block">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        type="text"
        name={`lm-transient-${id}`}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-lpignore="true"
        data-1p-ignore="true"
        data-form-type="other"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onEnter?.();
        }}
        className={[
          "pin-mask bg-paper-deep mt-2.5 h-12 w-full border px-3.5 tracking-[0.25em] transition-colors duration-150",
          "placeholder:tracking-normal placeholder:text-ink-faint/70",
          invalid ? "border-clay" : "border-line focus:border-ink",
        ].join(" ")}
      />
    </div>
  );
}
