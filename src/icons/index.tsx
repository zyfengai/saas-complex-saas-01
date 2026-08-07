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

export function IconSearch(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="10.75" cy="10.75" r="6.25" />
      <path d="M15.4 15.4L20 20" />
    </Base>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </Base>
  );
}

export function IconPencil(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M15.6 4.9l3.5 3.5L8.6 18.9 4.4 20l1.1-4.2z" />
      <path d="M13.7 6.8l3.5 3.5" />
    </Base>
  );
}

export function IconTrash(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4.75 6.75h14.5" />
      <path d="M9.5 6.75V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.75" />
      <path d="M6.5 6.75L7.4 20h9.2l.9-13.25" />
      <path d="M10.5 10.5v5.75M13.5 10.5v5.75" />
    </Base>
  );
}

export function IconTranslate(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.75 6.5h8" />
      <path d="M7.75 4.5v2" />
      <path d="M9.9 6.5c0 3.4-2.6 6.4-6.15 7.75" />
      <path d="M5.6 9.4c.9 2 2.6 3.6 4.8 4.4" />
      <path d="M12.5 20l4-10 4 10" />
      <path d="M13.9 16.6h5.2" />
    </Base>
  );
}

export function IconFlask(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9.75 3.75h4.5" />
      <path d="M10.5 3.75v5.6L5.6 17.4c-.7 1.2.1 2.85 1.55 2.85h9.7c1.45 0 2.25-1.65 1.55-2.85L13.5 9.35V3.75" />
      <path d="M7.9 14.25h8.2" />
    </Base>
  );
}

export function IconFile(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M13.5 3.75H7a1.5 1.5 0 0 0-1.5 1.5v13.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V8.75z" />
      <path d="M13.5 3.75v5h5" />
      <path d="M8.75 13h6.5M8.75 16.25h4.5" />
    </Base>
  );
}

export function IconUpload(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 15.5V4.25" />
      <path d="M8 8.25L12 4.25l4 4" />
      <path d="M4.75 15.5v2.75a1.5 1.5 0 0 0 1.5 1.5h11.5a1.5 1.5 0 0 0 1.5-1.5V15.5" />
    </Base>
  );
}

export function IconDownload(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 4.25V15.5" />
      <path d="M8 11.5l4 4 4-4" />
      <path d="M4.75 15.5v2.75a1.5 1.5 0 0 0 1.5 1.5h11.5a1.5 1.5 0 0 0 1.5-1.5V15.5" />
    </Base>
  );
}

export function IconEye(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M2.75 12s3.4-5.75 9.25-5.75S21.25 12 21.25 12s-3.4 5.75-9.25 5.75S2.75 12 2.75 12z" />
      <circle cx="12" cy="12" r="2.4" />
    </Base>
  );
}

export function IconClock(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.25V12l3 1.75" />
    </Base>
  );
}

export function IconMail(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3.25" y="5.5" width="17.5" height="13" rx="1.5" />
      <path d="M3.75 7l8.25 6 8.25-6" />
    </Base>
  );
}

export function IconWhatsApp(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4.4 19.6l1.1-3.75A7.75 7.75 0 1 1 8.4 18.6z" />
      <path d="M9.4 9.15c.35-.1.65 0 .85.4l.6 1.2c.15.3.1.6-.1.85l-.4.5c.55 1.1 1.45 2 2.55 2.55l.5-.4c.25-.2.55-.25.85-.1l1.2.6c.4.2.5.5.4.85-.2.75-.9 1.25-1.7 1.2-2.9-.2-5.3-2.6-5.5-5.5-.05-.8.45-1.5 1.2-1.7z" />
    </Base>
  );
}

export function IconBank(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.25 9.5L12 4.25l8.75 5.25" />
      <path d="M5.5 9.9v8.1M9.85 9.9v8.1M14.15 9.9v8.1M18.5 9.9v8.1" />
      <path d="M3.25 19.75h17.5" />
    </Base>
  );
}

export function IconExchange(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.75 8.75h15l-3.5-3.5" />
      <path d="M20.25 15.25h-15l3.5 3.5" />
    </Base>
  );
}

export function IconPrinter(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M7 9.25V4.25h10v5" />
      <rect x="3.75" y="9.25" width="16.5" height="7" rx="1.5" />
      <rect x="7" y="14" width="10" height="5.75" />
      <circle cx="17" cy="12" r="0.85" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function IconBarcode(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4.25 5.75v12.5M7 5.75v12.5M10.5 5.75v12.5M13.5 5.75v12.5M16.75 5.75v12.5M19.75 5.75v12.5" />
    </Base>
  );
}
