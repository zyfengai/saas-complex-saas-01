import { useEffect, useRef } from "react"
import JsBarcode from "jsbarcode"

/** Renders a CODE128 barcode into an inline SVG. Invalid/empty values render blank
 *  rather than throwing, so a missing field never breaks the label preview. */
export function BarcodeSvg({ value, height = 10 }: { value: string; height?: number }) {
  const ref = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    if (!ref.current) return
    if (!value) {
      ref.current.innerHTML = ""
      return
    }
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128",
        displayValue: false,
        margin: 0,
        height,
        width: 1,
      })
    } catch {
      ref.current.innerHTML = ""
    }
  }, [value, height])

  return <svg ref={ref} className="w-full" />
}
