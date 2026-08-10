import type { SVGProps } from "react"

export function StampSeal(props: SVGProps<SVGSVGElement>) {
  const id = "stamp-seal-path"
  return (
    <svg viewBox="0 0 200 200" width={132} height={132} {...props}>
      <defs>
        <path id={id} d="M 100 100 m -78 0 a 78 78 0 1 1 156 0 a 78 78 0 1 1 -156 0" />
      </defs>
      <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="100" cy="100" r="58" fill="none" stroke="currentColor" strokeWidth="1" />
      <text fill="currentColor" fontSize="13.5" letterSpacing="3" fontFamily="Playfair Display, serif">
        <textPath href={`#${id}`} startOffset="2%">
          AL-SHIFA LAB · PATIENT FILE ·
        </textPath>
      </text>
      <text x="100" y="93" textAnchor="middle" fill="currentColor" fontSize="16" fontFamily="Playfair Display, serif" fontWeight={600}>
        SHF
      </text>
      <text x="100" y="115" textAnchor="middle" fill="currentColor" fontSize="11" fontFamily="IBM Plex Mono, monospace" letterSpacing="1">
        REGISTERED
      </text>
      <path d="M92 128 l4 8 l4 -8 l4 8 l4 -8" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}
