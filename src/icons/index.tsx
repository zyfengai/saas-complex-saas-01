import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/** Document with a torn receipt foot — matches the ISSUE RECEIPT mark in the comp. */
export function ReceiptIcon({ width = 20, height = 20, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" width={width} height={height} aria-hidden="true" {...props}>
      <path
        {...base}
        d="M4.25 2.5h11.5v13.4l-1.92-1.4-1.91 1.4-1.92-1.4-1.92 1.4-1.91-1.4-1.92 1.4V2.5Z"
      />
      <path {...base} d="M7 6.2h6M7 9.1h6M7 12h3.4" />
    </svg>
  )
}

export function CaretDownIcon({ width = 12, height = 12, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" width={width} height={height} aria-hidden="true" {...props}>
      <path d="M1.6 4.1h8.8L6 9.2 1.6 4.1Z" fill="currentColor" />
    </svg>
  )
}

export function SearchIcon({ width = 18, height = 18, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 18 18" width={width} height={height} aria-hidden="true" {...props}>
      <circle {...base} cx="7.6" cy="7.6" r="5.1" />
      <path {...base} d="m11.4 11.4 4.1 4.1" />
    </svg>
  )
}

export function CloseIcon({ width = 18, height = 18, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 18 18" width={width} height={height} aria-hidden="true" {...props}>
      <path {...base} d="M4 4l10 10M14 4L4 14" />
    </svg>
  )
}

export function PrintIcon({ width = 18, height = 18, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 18 18" width={width} height={height} aria-hidden="true" {...props}>
      <path {...base} d="M5 6.6V2.4h8v4.2" />
      <path {...base} d="M3 6.6h12v6h-2v3H5v-3H3v-6Z" />
      <path {...base} d="M7 11.4h4" />
    </svg>
  )
}

export function ArrowRightIcon({ width = 16, height = 16, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" width={width} height={height} aria-hidden="true" {...props}>
      <path {...base} d="M2.6 8h10.2M9.2 4.4 12.8 8l-3.6 3.6" />
    </svg>
  )
}
