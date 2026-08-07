import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      width={20}
      height={20}
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconLock(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="4.5" y="10.5" width="15" height="9.5" rx="1.5" />
      <path d="M7.75 10.5V7.5a4.25 4.25 0 0 1 8.5 0v3" />
      <circle cx="12" cy="15.25" r="1.1" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function IconUser(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="8.25" r="3.5" />
      <path d="M4.75 20c0-3.6 3.25-6 7.25-6s7.25 2.4 7.25 6" />
    </Base>
  );
}

export function IconReceipt(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z" />
      <path d="M9 8.5h6M9 12h6" />
    </Base>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5.5 12.5l4.2 4.2 8.8-9.4" />
    </Base>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 9.5l6 5.5 6-5.5" />
    </Base>
  );
}

export function IconShield(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 3.25l7 2.6v6.05c0 4.05-2.8 7.35-7 8.85-4.2-1.5-7-4.8-7-8.85V5.85z" />
      <path d="M9.25 12.1l1.9 1.9 3.6-3.9" />
    </Base>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </Base>
  );
}

export function IconArrow(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4.5 12h15" />
      <path d="M13.5 6.5L19.5 12l-6 5.5" />
    </Base>
  );
}

export function IconLedger(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5.5 4h11a2 2 0 0 1 2 2v14H7.5a2 2 0 0 1-2-2z" />
      <path d="M5.5 16.5h13" />
      <path d="M9.5 8h5" />
    </Base>
  );
}
