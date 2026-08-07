import { useId } from "react";
import type { InputHTMLAttributes } from "react";

type FieldProps = {
  label: string;
  value: string;
  onChange: (next: string) => void;
  hint?: string;
  error?: string;
  dir?: "ltr" | "rtl";
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "dir" | "className"
>;

/** Ledger-style labelled input: small caps label, hairline rule, no card. */
export function Field({
  label,
  value,
  onChange,
  hint,
  error,
  dir,
  ...rest
}: FieldProps) {
  const id = useId();

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label-caps text-ink-soft block">
        {label}
      </label>
      <input
        id={id}
        dir={dir}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        className={[
          "bg-paper mt-2 h-11 w-full border px-3 text-[15px] transition-colors duration-150",
          "placeholder:text-ink-faint/70",
          error ? "border-clay" : "border-line focus:border-ink",
        ].join(" ")}
        {...rest}
      />
      {error ? (
        <p className="text-clay mt-1.5 text-[12px]">{error}</p>
      ) : hint ? (
        <p className="text-ink-faint mt-1.5 text-[12px]">{hint}</p>
      ) : null}
    </div>
  );
}
