import { useMemo, useState } from "react"
import { useI18n, type TKey } from "@/lib/i18n"
import { activePatients, fullNameAr, fullNameEn, loadPatients, type Patient } from "@/data/patients"
import { loadLabelTemplates, loadPrinters, type LabelTemplate } from "@/data/labels"
import { BarcodeSvg } from "@/components/BarcodeSvg"
import { IconSearch, IconPrinter, IconTestTube } from "@/icons"

const todayIso = () => new Date().toISOString().slice(0, 10)

function displayDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
}

export function Labels() {
  const { t, dir, lang } = useI18n()
  const patients = useMemo(() => activePatients(loadPatients()), [])
  const templates = useMemo(() => loadLabelTemplates(), [])
  const printers = useMemo(() => loadPrinters(), [])

  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<Patient | null>(null)
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "")
  const [printer, setPrinter] = useState(printers[0] ?? "")
  const [copies, setCopies] = useState(1)
  const [collectionDate, setCollectionDate] = useState(todayIso)
  const [slideNo, setSlideNo] = useState("1")
  const [autoIncrement, setAutoIncrement] = useState(true)

  const template = templates.find((tp) => tp.id === templateId) ?? templates[0]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const pool = !q
      ? patients
      : patients.filter(
          (p) =>
            fullNameEn(p).toLowerCase().includes(q) ||
            fullNameAr(p).includes(query.trim()) ||
            p.fileNo.toLowerCase().includes(q),
        )
    return pool.slice(0, 25)
  }, [patients, query])

  const copyList = useMemo(() => {
    const n = Math.min(Math.max(1, copies), 50)
    return Array.from({ length: n }, (_, i) => ({
      key: i,
      slideNo: template?.fields.slideNo && autoIncrement ? String((Number(slideNo) || 1) + i) : slideNo,
    }))
  }, [copies, template, autoIncrement, slideNo])

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr] print:hidden">
        {/* Patient search & controls */}
        <div className="flex flex-col gap-4">
          <div className="rounded-sm border border-hairline bg-card p-4">
            <span className="smallcaps text-ink-faint">{t("labelSelectPatient")}</span>
            <div className="relative mt-2.5">
              <span
                className={`pointer-events-none absolute inset-y-0 flex items-center text-ink-faint ${dir === "rtl" ? "right-3" : "left-3"}`}
              >
                <IconSearch width={15} height={15} />
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("labelSearchPlaceholder")}
                className={`ledger-input w-full rounded-sm py-2 text-sm ${dir === "rtl" ? "pe-9 ps-3" : "ps-9 pe-3"}`}
              />
            </div>
            <div className="mt-3 max-h-64 divide-y divide-hairline overflow-y-auto">
              {filtered.length === 0 && <p className="py-4 text-center text-xs text-ink-faint">{t("labelNoSelection")}</p>}
              {filtered.map((p) => (
                <button
                  key={p.fileNo}
                  type="button"
                  onClick={() => setSelected(p)}
                  className={`flex w-full flex-col gap-0.5 px-2 py-2 text-start text-sm transition-colors ${
                    selected?.fileNo === p.fileNo ? "bg-registrar/5" : "hover:bg-paper-deep"
                  }`}
                >
                  <span className="text-ink">{fullNameEn(p)}</span>
                  <span className="font-mono text-xs text-ink-faint">{p.fileNo}</span>
                </button>
              ))}
            </div>
          </div>

          {selected && template && (
            <div className="flex flex-col gap-3.5 rounded-sm border border-hairline bg-card p-4">
              <span className="smallcaps text-ink-faint">{t("labelPrintOptions")}</span>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-ink-soft">{t("labelSize")}</span>
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  className="ledger-input rounded-sm px-3 py-2 text-sm"
                >
                  {templates.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {lang === "ar" ? tp.nameAr : tp.nameEn} ({tp.widthMm}×{tp.heightMm}mm)
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-ink-soft">{t("labelPrinter")}</span>
                <select value={printer} onChange={(e) => setPrinter(e.target.value)} className="ledger-input rounded-sm px-3 py-2 text-sm">
                  <option value="">{t("labelPrinterSystemDefault")}</option>
                  {printers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-ink-faint">{t("labelPrinterHint")}</span>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-ink-soft">{t("labelCollectionDate")}</span>
                <input
                  type="date"
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  className="ledger-input rounded-sm px-3 py-2 text-sm"
                />
              </label>

              {template.fields.slideNo && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs text-ink-soft">{t("labelSlideNo")}</span>
                    <input
                      value={slideNo}
                      onChange={(e) => setSlideNo(e.target.value)}
                      className="ledger-input rounded-sm px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="mt-6 flex items-center gap-2 text-xs text-ink-soft">
                    <input type="checkbox" checked={autoIncrement} onChange={(e) => setAutoIncrement(e.target.checked)} />
                    {t("labelAutoIncrement")}
                  </label>
                </div>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-ink-soft">{t("labelCopies")}</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={copies}
                  onChange={(e) => setCopies(Number(e.target.value) || 1)}
                  className="ledger-input rounded-sm px-3 py-2 text-sm tabular-nums"
                />
              </label>

              <button
                type="button"
                onClick={() => window.print()}
                className="ledger-btn mt-1 flex items-center justify-center gap-2 rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep"
              >
                <IconPrinter width={15} height={15} />
                {t("labelPrint")}
              </button>
            </div>
          )}
        </div>

        {/* On-screen preview (also used, unscaled, as the actual print output) */}
        <div className="rounded-sm border border-hairline bg-card p-6">
          <span className="smallcaps text-ink-faint">{t("labelPreview")}</span>
          {!selected || !template ? (
            <div className="mt-6 flex flex-col items-center gap-2 py-16 text-ink-faint">
              <IconTestTube width={28} height={28} />
              <p className="text-sm">{t("labelNoSelection")}</p>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-4">
              {copyList.map((c) => (
                <LabelSheet
                  key={c.key}
                  patient={selected}
                  template={template}
                  collectionDate={collectionDate}
                  slideNo={c.slideNo}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Print-only area: identical markup, made visible and positioned by @media print below */}
      {selected && template && (
        <div id="label-print-area" className="hidden print:block">
          {copyList.map((c) => (
            <LabelSheet
              key={c.key}
              patient={selected}
              template={template}
              collectionDate={collectionDate}
              slideNo={c.slideNo}
              t={t}
              printMode
            />
          ))}
        </div>
      )}

      {template && (
        <style>{`
          @media print {
            @page { size: ${template.widthMm}mm ${template.heightMm}mm; margin: 0; }
            body { background: #fff !important; }
            body * { visibility: hidden; }
            #label-print-area, #label-print-area * { visibility: visible; }
            #label-print-area { position: absolute; inset: 0; margin: 0; padding: 0; }
            #label-print-area .label-sheet {
              page-break-after: always;
              border: none !important;
              box-shadow: none !important;
            }
          }
        `}</style>
      )}
    </div>
  )
}

interface LabelSheetProps {
  patient: Patient
  template: LabelTemplate
  collectionDate: string
  slideNo: string
  t: (key: TKey) => string
  printMode?: boolean
}

function LabelSheet({ patient, template, collectionDate, slideNo, t, printMode }: LabelSheetProps) {
  const { fields } = template
  const barcodeValue = fields.slideNo && slideNo ? `${patient.fileNo}-S${slideNo}` : patient.fileNo
  return (
    <div
      className="label-sheet flex flex-col justify-between overflow-hidden border border-hairline-strong bg-white p-1.5"
      style={{ width: `${template.widthMm}mm`, height: `${template.heightMm}mm` }}
    >
      <div className="flex flex-col gap-px leading-tight">
        {fields.name && (
          <>
            <span className="truncate text-[7pt] font-medium text-black">{fullNameEn(patient)}</span>
            <span className="truncate text-[6.5pt] text-black" dir="rtl">
              {fullNameAr(patient)}
            </span>
          </>
        )}
        {fields.dob && (
          <span className="text-[6.5pt] text-black">
            {t("dob")}: {patient.dob}
          </span>
        )}
        {fields.collectionDate && (
          <span className="text-[6.5pt] text-black">
            {t("labelCollectionDateShort")}: {displayDate(collectionDate)}
          </span>
        )}
        {fields.pmpId && <span className="font-mono text-[6.5pt] font-medium text-black">{patient.fileNo}</span>}
        {fields.slideNo && slideNo && (
          <span className="text-[6.5pt] text-black">
            {t("labelSlideNoShort")}: {slideNo}
          </span>
        )}
      </div>
      {fields.barcode && (
        <div className="mt-0.5">
          <BarcodeSvg value={barcodeValue} height={printMode ? 8 : 10} />
        </div>
      )}
    </div>
  )
}
