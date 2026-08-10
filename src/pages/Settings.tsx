import { useState, type FormEvent } from "react"
import { useAuth, USERS } from "@/lib/auth"
import { useI18n, type TKey } from "@/lib/i18n"
import { IconSettings, IconLock, IconFile, IconPrinter, IconTrash, IconClock } from "@/icons"
import {
  loadReceiptConfig,
  saveReceiptConfig,
  type ReceiptConfig,
  type ReceiptLanguage,
} from "@/data/receipt"
import {
  DEFAULT_LABEL_TEMPLATES,
  loadLabelTemplates,
  loadPrinters,
  saveLabelTemplates,
  savePrinters,
  type LabelFieldFlags,
  type LabelTemplate,
} from "@/data/labels"
import { loadDeletionLog, type DeletedObjectType } from "@/data/deletionLog"

const roleKey = {
  super_admin: "role_super_admin",
  sub_admin: "role_sub_admin",
  technician: "role_technician",
  doctor: "role_doctor",
  staff: "role_staff",
} as const

export function Settings() {
  const { currentUser, changeSystemPassword, changeUserPin } = useAuth()
  const { t } = useI18n()

  if (!currentUser) return null

  if (currentUser.role !== "super_admin") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-sm border border-dashed border-hairline-strong bg-card px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-registrar/25 bg-registrar/5 text-registrar">
          <IconLock width={22} height={22} />
        </span>
        <h2 className="font-display text-2xl text-ink">{t("securitySettings")}</h2>
        <p className="max-w-sm text-sm text-ink-faint">{t("secOnlyAdmin")}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-registrar/25 bg-registrar/5 text-registrar">
          <IconSettings width={18} height={18} />
        </span>
        <div>
          <h2 className="font-display text-xl text-ink">{t("securitySettings")}</h2>
          <p className="text-xs text-ink-faint">{t("secOnlyAdmin")}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SystemPasswordCard changeSystemPassword={changeSystemPassword} />
        <UserPinCard changeUserPin={changeUserPin} />
      </div>

      <ReceiptConfigCard />
      <LabelTemplatesCard />
      <DeletionLogCard />
    </div>
  )
}

function ReceiptConfigCard() {
  const { t } = useI18n()
  const [cfg, setCfg] = useState<ReceiptConfig>(loadReceiptConfig())
  const [saved, setSaved] = useState(false)

  function update<K extends keyof ReceiptConfig>(key: K, value: ReceiptConfig[K]) {
    setCfg((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    saveReceiptConfig(cfg)
    setSaved(true)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-sm border border-hairline bg-card p-5">
      <div className="flex items-center gap-2">
        <IconFile width={16} height={16} className="text-registrar" />
        <h3 className="smallcaps text-ink-soft">{t("receiptSettings")}</h3>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-faint">{t("receiptClinicEn")}</span>
          <input value={cfg.clinicNameEn} onChange={(e) => update("clinicNameEn", e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-faint">{t("receiptClinicAr")}</span>
          <input value={cfg.clinicNameAr} onChange={(e) => update("clinicNameAr", e.target.value)} dir="rtl" className="ledger-input rounded-sm px-3 py-2.5 text-sm font-arabic" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-faint">{t("receiptAddressEn")}</span>
          <input value={cfg.addressLineEn} onChange={(e) => update("addressLineEn", e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-faint">{t("receiptAddressAr")}</span>
          <input value={cfg.addressLineAr} onChange={(e) => update("addressLineAr", e.target.value)} dir="rtl" className="ledger-input rounded-sm px-3 py-2.5 text-sm font-arabic" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-faint">{t("receiptPhone")}</span>
          <input value={cfg.phone} onChange={(e) => update("phone", e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-ink-faint">{t("receiptDefaultLang")}</span>
          <select value={cfg.language} onChange={(e) => update("language", e.target.value as ReceiptLanguage)} className="ledger-input rounded-sm px-3 py-2.5 text-sm">
            <option value="both">{t("langBoth")}</option>
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-xs text-ink-faint">{t("receiptFooterEn")}</span>
          <input value={cfg.footerNoteEn} onChange={(e) => update("footerNoteEn", e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
        </label>
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-xs text-ink-faint">{t("receiptFooterAr")}</span>
          <input value={cfg.footerNoteAr} onChange={(e) => update("footerNoteAr", e.target.value)} dir="rtl" className="ledger-input rounded-sm px-3 py-2.5 text-sm font-arabic" />
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={cfg.showExpectedRelease} onChange={(e) => update("showExpectedRelease", e.target.checked)} className="accent-[#b3352b]" />
          {t("receiptShowRelease")}
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={cfg.includeFamilyByDefault} onChange={(e) => update("includeFamilyByDefault", e.target.checked)} className="accent-[#b3352b]" />
          {t("receiptIncludeFamily")}
        </label>
      </div>
      {saved && <p className="text-xs text-registrar-deep">{t("secSaved")}</p>}
      <button type="submit" className="ledger-btn self-start rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep">
        {t("secSave")}
      </button>
    </form>
  )
}

function SystemPasswordCard({
  changeSystemPassword,
}: {
  changeSystemPassword: (current: string, next: string) => Promise<boolean>
}) {
  const { t } = useI18n()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle")

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const ok = await changeSystemPassword(current, next)
    setStatus(ok ? "ok" : "error")
    if (ok) {
      setCurrent("")
      setNext("")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-sm border border-hairline bg-card p-5">
      <h3 className="smallcaps text-ink-soft">{t("secSystemPassword")}</h3>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secCurrentSystem")}</span>
        <input
          type="password"
          autoComplete="off"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secNewSystem")}</span>
        <input
          type="password"
          autoComplete="off"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
        />
      </label>
      {status === "ok" && <p className="text-xs text-registrar-deep">{t("secSaved")}</p>}
      {status === "error" && <p className="text-xs text-registrar-deep">{t("secError")}</p>}
      <button
        type="submit"
        disabled={!current || !next}
        className="ledger-btn self-start rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep disabled:opacity-50"
      >
        {t("secSave")}
      </button>
    </form>
  )
}

function UserPinCard({ changeUserPin }: { changeUserPin: (userId: string, next: string) => Promise<boolean> }) {
  const { t, lang } = useI18n()
  const [userId, setUserId] = useState(USERS[0].id)
  const [pin, setPin] = useState("")
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle")

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const ok = await changeUserPin(userId, pin)
    setStatus(ok ? "ok" : "error")
    if (ok) setPin("")
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-sm border border-hairline bg-card p-5">
      <h3 className="smallcaps text-ink-soft">{t("secUserPin")}</h3>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secSelectUser")}</span>
        <select value={userId} onChange={(e) => setUserId(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm">
          {USERS.map((u) => (
            <option key={u.id} value={u.id}>
              {lang === "ar" ? u.nameAr : u.nameEn} — {t(roleKey[u.role])}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secNewPin")}</span>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
        />
      </label>
      {status === "ok" && <p className="text-xs text-registrar-deep">{t("secSaved")}</p>}
      {status === "error" && <p className="text-xs text-registrar-deep">{t("secError")}</p>}
      <button
        type="submit"
        disabled={pin.length < 4}
        className="ledger-btn self-start rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep disabled:opacity-50"
      >
        {t("secSave")}
      </button>
    </form>
  )
}

const FIELD_KEYS: (keyof LabelFieldFlags)[] = ["name", "dob", "collectionDate", "pmpId", "barcode", "slideNo"]
const FIELD_LABEL_KEY: Record<keyof LabelFieldFlags, TKey> = {
  name: "labelFieldName",
  dob: "labelFieldDob",
  collectionDate: "labelFieldCollectionDate",
  pmpId: "labelFieldPmpId",
  barcode: "labelFieldBarcode",
  slideNo: "labelFieldSlideNo",
}

/** Lets the super admin adjust label sizes/fields and the remembered printer
 *  list, so the Labels module can keep evolving without code changes. */
function LabelTemplatesCard() {
  const { t, lang } = useI18n()
  const [templates, setTemplates] = useState<LabelTemplate[]>(() => loadLabelTemplates())
  const [printers, setPrinters] = useState<string[]>(() => loadPrinters())
  const [newPrinter, setNewPrinter] = useState("")
  const [saved, setSaved] = useState(false)

  function updateTemplate(id: string, patch: Partial<LabelTemplate>) {
    setTemplates((prev) => prev.map((tp) => (tp.id === id ? { ...tp, ...patch } : tp)))
    setSaved(false)
  }

  function toggleField(id: string, field: keyof LabelFieldFlags) {
    setTemplates((prev) =>
      prev.map((tp) => (tp.id === id ? { ...tp, fields: { ...tp.fields, [field]: !tp.fields[field] } } : tp)),
    )
    setSaved(false)
  }

  function handleSave() {
    saveLabelTemplates(templates)
    savePrinters(printers)
    setSaved(true)
  }

  function resetDefaults() {
    setTemplates(DEFAULT_LABEL_TEMPLATES)
    setSaved(false)
  }

  function addPrinter() {
    const name = newPrinter.trim()
    if (!name || printers.includes(name)) return
    setPrinters((prev) => [...prev, name])
    setNewPrinter("")
    setSaved(false)
  }

  function removePrinter(name: string) {
    setPrinters((prev) => prev.filter((p) => p !== name))
    setSaved(false)
  }

  return (
    <div className="flex flex-col gap-4 rounded-sm border border-hairline bg-card p-5">
      <div className="flex items-center gap-2">
        <IconPrinter width={16} height={16} className="text-registrar" />
        <h3 className="smallcaps text-ink-soft">{t("labelTemplatesTitle")}</h3>
      </div>

      <div className="flex flex-col gap-4">
        {templates.map((tp) => (
          <div key={tp.id} className="rounded-sm border border-hairline bg-paper p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink">{lang === "ar" ? tp.nameAr : tp.nameEn}</span>
              {tp.builtin && <span className="smallcaps text-ink-faint">{t("labelBuiltin")}</span>}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-ink-faint">{t("labelTemplateWidth")}</span>
                <input
                  type="number"
                  min={5}
                  value={tp.widthMm}
                  onChange={(e) => updateTemplate(tp.id, { widthMm: Number(e.target.value) || tp.widthMm })}
                  className="ledger-input rounded-sm px-2 py-1.5 text-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-ink-faint">{t("labelTemplateHeight")}</span>
                <input
                  type="number"
                  min={5}
                  value={tp.heightMm}
                  onChange={(e) => updateTemplate(tp.id, { heightMm: Number(e.target.value) || tp.heightMm })}
                  className="ledger-input rounded-sm px-2 py-1.5 text-sm tabular-nums"
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {FIELD_KEYS.map((field) => (
                <label key={field} className="flex items-center gap-1.5 text-xs text-ink-soft">
                  <input type="checkbox" checked={tp.fields[field]} onChange={() => toggleField(tp.id, field)} className="accent-[#b3352b]" />
                  {t(FIELD_LABEL_KEY[field])}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="h-px bg-hairline" />

      <div className="flex flex-col gap-2">
        <span className="text-xs text-ink-faint">{t("labelPrintersTitle")}</span>
        <div className="flex flex-wrap gap-2">
          {printers.map((p) => (
            <span key={p} className="flex items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 py-1 text-xs text-ink-soft">
              {p}
              <button type="button" onClick={() => removePrinter(p)} className="text-ink-faint hover:text-registrar-deep">
                ×
              </button>
            </span>
          ))}
          {printers.length === 0 && <span className="text-xs text-ink-faint">{t("labelNoPrinters")}</span>}
        </div>
        <div className="flex gap-2">
          <input
            value={newPrinter}
            onChange={(e) => setNewPrinter(e.target.value)}
            placeholder={t("labelPrinterNamePlaceholder")}
            className="ledger-input flex-1 rounded-sm px-3 py-2 text-sm"
          />
          <button type="button" onClick={addPrinter} className="ledger-btn rounded-sm border border-hairline-strong px-3 py-2 text-sm text-ink-soft hover:border-registrar/50 hover:text-registrar-deep">
            {t("labelAddPrinter")}
          </button>
        </div>
      </div>

      {saved && <p className="text-xs text-registrar-deep">{t("secSaved")}</p>}
      <div className="flex gap-3">
        <button type="button" onClick={handleSave} className="ledger-btn self-start rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep">
          {t("secSave")}
        </button>
        <button type="button" onClick={resetDefaults} className="ledger-btn self-start rounded-sm border border-hairline-strong px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
          {t("labelResetDefaults")}
        </button>
      </div>
    </div>
  )
}

const DEL_TYPE_LABEL_KEY: Record<DeletedObjectType, TKey> = {
  patient: "delObjType_patient",
  visitTestItem: "delObjType_visitTestItem",
  expense: "delObjType_expense",
  resultTemplate: "delObjType_resultTemplate",
}

/** Read-only audit trail of every deletion across the system: who, when, and what. */
function DeletionLogCard() {
  const { t } = useI18n()
  const entries = loadDeletionLog()

  return (
    <div className="flex flex-col gap-4 rounded-sm border border-hairline bg-card p-5">
      <div className="flex items-center gap-2">
        <IconTrash width={16} height={16} className="text-registrar" />
        <h3 className="smallcaps text-ink-soft">{t("deletionLogTitle")}</h3>
      </div>
      {entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-faint">{t("deletionLogEmpty")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="smallcaps border-b border-hairline text-ink-faint">
                <th className="px-2 py-2 text-start font-medium">
                  <span className="inline-flex items-center gap-1">
                    <IconClock width={12} height={12} />
                    {t("colDate")}
                  </span>
                </th>
                <th className="px-2 py-2 text-start font-medium">{t("colType")}</th>
                <th className="px-2 py-2 text-start font-medium">{t("colObject")}</th>
                <th className="px-2 py-2 text-start font-medium">{t("colOperator")}</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-b border-hairline last:border-0">
                  <td className="px-2 py-2 text-ink-soft">{new Date(e.at).toLocaleString()}</td>
                  <td className="px-2 py-2 text-ink-soft">{t(DEL_TYPE_LABEL_KEY[e.objectType])}</td>
                  <td className="px-2 py-2 text-ink">{e.objectLabel}</td>
                  <td className="px-2 py-2 text-ink-soft">{e.byName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
