import { forwardRef } from "react";
import { encodeCode39 } from "@/lib/barcode";
import { fullName, type Patient } from "@/data/patients";
import { toMm, type LabelFormat } from "@/data/labels";

export type LabelTicket = {
  /** Unique per printed label, so React keys survive a re-order. */
  key: string;
  patient: Patient;
  collectedOn: string;
  /** Blank on stocks that do not carry one. */
  slideNo: string;
  testName: string;
  testNameAr: string;
};

/** The barcode is the PMP number; slides carry their own number instead. */
function barcodeValue(ticket: LabelTicket): string {
  return ticket.slideNo || ticket.patient.id;
}

function Barcode({
  value,
  heightMm,
  widthMm,
}: {
  value: string;
  heightMm: number;
  widthMm: number;
}) {
  const code = encodeCode39(value);
  if (code.units <= 0) return null;
  return (
    <svg
      viewBox={`0 0 ${code.units} 10`}
      preserveAspectRatio="none"
      width={`${widthMm}mm`}
      height={`${heightMm}mm`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={value}
    >
      <rect x={0} y={0} width={code.units} height={10} fill="#ffffff" />
      {code.bars.map((bar, index) => (
        <rect
          key={index}
          x={bar.x}
          y={0}
          width={bar.width}
          height={10}
          fill="#000000"
        />
      ))}
    </svg>
  );
}

function Line({
  label,
  value,
  pt,
}: {
  label: string;
  value: string;
  pt: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: "0.5em",
        lineHeight: 1.25,
        fontSize: `${pt}pt`,
      }}
    >
      <span style={{ color: "#444", flexShrink: 0 }}>{label}</span>
      <span
        style={{
          fontVariantNumeric: "tabular-nums",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </span>
    </div>
  );
}

/**
 * The labels themselves, at true stock size in millimetres. Rendered black on
 * white with no borrowed colour: a thermal label printer has one ink, and the
 * paper theme would only print as grey.
 *
 * Each label is its own page. The page box is set from the chosen format by
 * the panel that opens this, so the stock in the printer and the page the
 * browser lays out are the same size.
 */
export const LabelSheet = forwardRef<
  HTMLDivElement,
  {
    tickets: LabelTicket[];
    format: LabelFormat;
    lang: "en" | "ar";
    printer: string;
    labels: {
      dob: string;
      collectedOn: string;
      patientId: string;
      slideNo: string;
      test: string;
    };
    formatDate: (iso: string) => string;
  }
>(function LabelSheet(
  { tickets, format, lang, printer, labels, formatDate },
  ref,
) {
  const widthMm = toMm(format.width, format.unit);
  const heightMm = toMm(format.height, format.unit);
  const padMm = Math.max(1.2, Math.min(widthMm, heightMm) * 0.05);
  const innerMm = widthMm - padMm * 2;
  const barcodeMm = Math.max(6, heightMm * format.barcodeRatio);
  const show = (field: string) => format.fields.includes(field as never);

  return (
    <div ref={ref} data-printer={printer}>
      {tickets.map((ticket) => {
        const value = barcodeValue(ticket);
        return (
          <div
            key={ticket.key}
            className="label-page"
            style={{
              width: `${widthMm}mm`,
              height: `${heightMm}mm`,
              padding: `${padMm}mm`,
              boxSizing: "border-box",
              background: "#ffffff",
              color: "#000000",
              fontFamily: "'Helvetica Neue', Arial, sans-serif",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              overflow: "hidden",
            }}
            dir={lang === "ar" ? "rtl" : "ltr"}
          >
            <div style={{ minHeight: 0 }}>
              {show("name") && (
                <div
                  style={{
                    fontSize: `${format.fontPt + 1.5}pt`,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {fullName(ticket.patient, "en")}
                </div>
              )}
              {show("nameAr") && (
                <div
                  dir="rtl"
                  style={{
                    fontSize: `${format.fontPt + 1}pt`,
                    lineHeight: 1.25,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {fullName(ticket.patient, "ar")}
                </div>
              )}

              <div style={{ marginTop: "0.35em" }}>
                {show("patientId") && (
                  <Line
                    label={labels.patientId}
                    value={ticket.patient.id}
                    pt={format.fontPt}
                  />
                )}
                {show("slideNo") && ticket.slideNo && (
                  <Line
                    label={labels.slideNo}
                    value={ticket.slideNo}
                    pt={format.fontPt}
                  />
                )}
                {show("dob") && (
                  <Line
                    label={labels.dob}
                    value={formatDate(ticket.patient.dob)}
                    pt={format.fontPt}
                  />
                )}
                {show("collectedOn") && (
                  <Line
                    label={labels.collectedOn}
                    value={formatDate(ticket.collectedOn)}
                    pt={format.fontPt}
                  />
                )}
                {show("testName") && ticket.testName && (
                  <Line
                    label={labels.test}
                    value={lang === "ar" ? ticket.testNameAr : ticket.testName}
                    pt={format.fontPt}
                  />
                )}
              </div>
            </div>

            {show("barcode") && (
              <div dir="ltr" style={{ marginTop: "0.3em" }}>
                <Barcode value={value} heightMm={barcodeMm} widthMm={innerMm} />
                <div
                  style={{
                    fontSize: `${Math.max(5, format.fontPt - 1.5)}pt`,
                    letterSpacing: "0.08em",
                    textAlign: "center",
                    fontVariantNumeric: "tabular-nums",
                    marginTop: "0.15em",
                  }}
                >
                  {value}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
});
