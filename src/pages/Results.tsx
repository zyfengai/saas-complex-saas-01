import { useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useI18n, type TKey } from "@/lib/i18n"
import { useAuth, type Role } from "@/lib/auth"
import {
  activePatients,
  balanceDue,
  fullNameAr,
  fullNameEn,
  loadPatients,
  type Patient,
} from "@/data/patients"
import {
  RESULT_STATUS_META,
  audit,
  formatAuditTime,
  loadResults,
  saveResults,
  type LabResult,
  type ResultStatus,
} from "@/data/results"
import { logDeletion } from "@/data/deletionLog"
import {
  downloadStoredFile,
  loadTemplates,
  openStoredFile,
  saveTemplates,
  type ResultTemplate,
} from "@/data/templates"
import { IconClipboard, IconFile, IconPlus, IconSearch, IconAlert, IconUsers } from "@/icons"

const statusKey: Record<ResultStatus, TKey> = {
  pending: "resStatus_pending",
  in_progress: "resStatus_in_progress",
  completed: "resStatus_completed",
  delivered: "resStatus_delivered",
}

const CAN_EDIT: Role[] = ["super_admin", "technician"]
const CAN_APPROVE: Role[] = ["super_admin", "doctor"]
const CAN_DELIVER: Role[] = ["super_admin", "sub_admin", "doctor", "staff"]
const CAN_MANAGE_TEMPLATES: Role[] = ["super_admin", "sub_admin", "doctor"]

const WORD_PDF = ".doc,.docx,.pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf"

function currency(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

export function Results() {
  const { t, lang, dir } = useI18n()
  const { currentUser } = useAuth()
  const patients = useMemo<Patient[]>(() => activePatients(loadPatients()), [])
  const [results, setResults] = useState<LabResult[]>(() => loadResults(patients))
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<ResultStatus | "">("")
  const [expanded, setExpanded] = useState<string | null>(null)

  if (!currentUser) return null
  const operator = { id: currentUser.id, name: lang === "ar" ? currentUser.nameAr : currentUser.nameEn }

  function patientOf(r: LabResult): Patient | undefined {
    return patients.find((p) => p.fileNo === r.patientFileNo)
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return results
      .filter((r) => {
        const p = patientOf(r)
        const matchesQuery =
          !q ||
          r.testName.toLowerCase().includes(q) ||
          r.patientFileNo.toLowerCase().includes(q) ||
          (p && fullNameEn(p).toLowerCase().includes(q)) ||
          (p && fullNameAr(p).includes(q))
        const matchesStatus = !statusFilter || r.status === statusFilter
        return matchesQuery && matchesStatus
      })
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, query, statusFilter, patients])

  function updateResult(next: LabResult) {
    setResults((prev) => {
      const copy = prev.map((r) => (r.id === next.id ? next : r))
      saveResults(copy)
      return copy
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <TemplateManager operatorName={operator.name} operatorId={operator.id} canManage={CAN_MANAGE_TEMPLATES.includes(currentUser.role)} />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-sm border border-hairline bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <span className={`pointer-events-none absolute inset-y-0 flex items-center text-ink-faint ${dir === "rtl" ? "right-3" : "left-3"}`}>
            <IconSearch width={16} height={16} />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchResults")}
            className={`ledger-input w-full rounded-sm py-2.5 text-sm ${dir === "rtl" ? "pe-9 ps-3" : "ps-9 pe-3"}`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ResultStatus | "")}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
        >
          <option value="">{t("allStatuses")}</option>
          {(Object.keys(statusKey) as ResultStatus[]).map((s) => (
            <option key={s} value={s}>
              {t(statusKey[s])}
            </option>
          ))}
        </select>
      </div>

      {/* Results table */}
      <div className="overflow-hidden rounded-sm border border-hairline bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="smallcaps border-b border-hairline text-ink-faint">
                <th className="px-4 py-3 text-start font-medium">{t("colPatientEn")}</th>
                <th className="px-4 py-3 text-start font-medium">{t("colTests")}</th>
                <th className="px-4 py-3 text-start font-medium">{t("visitDate")}</th>
                <th className="px-4 py-3 text-start font-medium">{t("colStatus")}</th>
                <th className="px-4 py-3 text-end font-medium">{t("colBalance")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-ink-faint">
                    {t("noResults")}
                  </td>
                </tr>
              )}
              {filtered.map((r) => {
                const p = patientOf(r)
                const isOpen = expanded === r.id
                const balance = p ? balanceDue(p) : 0
                const meta = RESULT_STATUS_META[r.status]
                return (
                  <FragmentRow
                    key={r.id}
                    expanded={isOpen}
                    onToggle={() => setExpanded(isOpen ? null : r.id)}
                    cells={
                      <>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="text-ink">{p ? fullNameEn(p) : r.patientFileNo}</span>
                            <span className="font-mono text-[11px] text-ink-faint">{r.patientFileNo}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-ink-soft">{r.testName}</td>
                        <td className="px-4 py-3.5 text-ink-soft">{r.visitDate}</td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-medium ${meta.chip}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                            {t(statusKey[r.status])}
                          </span>
                        </td>
                        <td className={`px-4 py-3.5 text-end font-medium tabular-nums ${balance > 0 ? "text-registrar" : "text-ink-soft"}`}>
                          {currency(balance)}
                        </td>
                      </>
                    }
                    detail={
                      <ResultDetail
                        result={r}
                        patient={p}
                        operator={operator}
                        role={currentUser.role}
                        onChange={updateResult}
                      />
                    }
                  />
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function FragmentRow({
  expanded,
  onToggle,
  cells,
  detail,
}: {
  expanded: boolean
  onToggle: () => void
  cells: React.ReactNode
  detail: React.ReactNode
}) {
  return (
    <>
      <tr onClick={onToggle} className={`ledger-row border-b border-hairline ${expanded ? "ledger-row-selected" : ""}`}>
        {cells}
      </tr>
      <AnimatePresence>
        {expanded && (
          <tr>
            <td colSpan={5} className="border-b border-hairline bg-paper-deep/40 p-0">
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="overflow-hidden"
              >
                {detail}
              </motion.div>
            </td>
          </tr>
        )}
      </AnimatePresence>
    </>
  )
}

function ResultDetail({
  result,
  patient,
  operator,
  role,
  onChange,
}: {
  result: LabResult
  patient: Patient | undefined
  operator: { id: string; name: string }
  role: Role
  onChange: (r: LabResult) => void
}) {
  const { t, lang } = useI18n()
  const [values, setValues] = useState(result.values)
  const fileRef = useRef<HTMLInputElement>(null)

  const canEdit = CAN_EDIT.includes(role) && (result.status === "pending" || result.status === "in_progress")
  const canApprove = CAN_APPROVE.includes(role) && result.status === "in_progress"
  const canDeliver = CAN_DELIVER.includes(role) && result.status === "completed"
  const balance = patient ? balanceDue(patient) : 0

  function save() {
    const isStart = result.status === "pending"
    onChange({
      ...result,
      values,
      status: isStart ? "in_progress" : result.status,
      history: [...result.history, audit(operator, t("actSaved"))],
    })
  }

  function uploadFile(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      onChange({
        ...result,
        fileName: file.name,
        fileDataUrl: String(reader.result),
        status: result.status === "pending" ? "in_progress" : result.status,
        history: [...result.history, audit(operator, `${t("actFile")}: ${file.name}`)],
      })
    }
    reader.readAsDataURL(file)
  }

  function approve() {
    onChange({
      ...result,
      status: "completed",
      history: [...result.history, audit(operator, t("actApproved"))],
    })
  }

  function deliver() {
    onChange({
      ...result,
      status: "delivered",
      history: [...result.history, audit(operator, t("actDelivered"))],
    })
  }

  const phoneDigits = patient?.mobile.replace(/\D/g, "") ?? ""
  const waText = encodeURIComponent(
    `Al-Shifa Laboratory: your test result (${result.testName}, visit ${result.visitDate}) has been delivered. نتيجة فحصك جاهزة.`,
  )
  const mailSubject = encodeURIComponent(`Al-Shifa Lab Result - ${result.testName}`)
  const mailBody = encodeURIComponent(
    `Dear ${patient ? fullNameEn(patient) : ""},\n\nYour test result (${result.testName}) from your visit on ${result.visitDate} has been delivered.\n\nAl-Shifa Laboratory`,
  )

  return (
    <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-2">
      {/* Left: editing + workflow */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="smallcaps text-ink-faint">{t("resultValues")}</span>
          <textarea
            value={values}
            onChange={(e) => setValues(e.target.value)}
            readOnly={!canEdit}
            rows={5}
            placeholder={t("resultValuesHint")}
            className={`ledger-input rounded-sm px-3 py-2.5 text-sm ${canEdit ? "" : "opacity-70"}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept={WORD_PDF}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadFile(f)
                  e.target.value = ""
                }}
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="ledger-btn flex items-center gap-1.5 rounded-sm border border-hairline-strong px-3 py-2 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
              >
                <IconPlus width={13} height={13} />
                {t("uploadFile")}
              </button>
              <button
                onClick={save}
                className="ledger-btn rounded-sm bg-registrar px-3.5 py-2 text-xs font-medium text-card hover:bg-registrar-deep"
              >
                {t("saveDraft")}
              </button>
            </>
          )}
          {result.fileName && result.fileDataUrl && (
            <span className="flex items-center gap-1.5 rounded-sm border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink-soft">
              <IconFile width={13} height={13} className="text-registrar" />
              <span className="max-w-40 truncate">{result.fileName}</span>
              <button onClick={() => openStoredFile(result.fileDataUrl!)} className="font-medium text-registrar-deep hover:underline">
                {t("viewFile")}
              </button>
              <button onClick={() => downloadStoredFile(result.fileDataUrl!, result.fileName!)} className="font-medium text-registrar-deep hover:underline">
                {t("downloadFile")}
              </button>
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-hairline pt-4">
          {canApprove && (
            <button onClick={approve} className="ledger-btn rounded-sm bg-registrar px-3.5 py-2 text-xs font-medium text-card hover:bg-registrar-deep">
              {t("approve")}
            </button>
          )}
          {canDeliver && (
            <button onClick={deliver} className="ledger-btn rounded-sm bg-registrar px-3.5 py-2 text-xs font-medium text-card hover:bg-registrar-deep">
              {t("markDelivered")}
            </button>
          )}
        </div>

        {result.status === "delivered" && (
          <div className="flex flex-col gap-2 rounded-sm border border-hairline bg-paper px-4 py-3.5">
            <span className="smallcaps text-ink-soft">{t("notifyTitle")}</span>
            {balance > 0 ? (
              <p className="flex items-start gap-2 text-xs text-registrar-deep">
                <IconAlert width={14} height={14} className="mt-0.5 shrink-0" />
                {t("notifyBlocked")}
              </p>
            ) : (
              <>
                <p className="text-xs text-ink-faint">{t("notifyHint")}</p>
                <div className="flex gap-2">
                  <a
                    href={`https://wa.me/${phoneDigits}?text=${waText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ledger-btn rounded-sm bg-registrar px-3.5 py-2 text-xs font-medium text-card hover:bg-registrar-deep"
                  >
                    {t("notifyWhatsApp")}
                  </a>
                  <a
                    href={`mailto:${patient?.email ?? ""}?subject=${mailSubject}&body=${mailBody}`}
                    className="ledger-btn rounded-sm border border-registrar/40 px-3.5 py-2 text-xs text-registrar-deep hover:bg-registrar/5"
                  >
                    {t("notifyEmail")}
                  </a>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Right: history */}
      <div className="flex flex-col gap-3">
        <span className="smallcaps text-ink-faint">{t("history")}</span>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="smallcaps text-ink-faint">
              <th className="py-1.5 text-start font-medium">{t("colTime")}</th>
              <th className="py-1.5 text-start font-medium">{t("colOperator")}</th>
              <th className="py-1.5 text-start font-medium">{t("colAction")}</th>
            </tr>
          </thead>
          <tbody>
            {[...result.history].reverse().map((h, i) => (
              <tr key={i} className="border-t border-hairline">
                <td className="py-2 text-ink-soft">{formatAuditTime(h.at, lang)}</td>
                <td className="py-2 text-ink">{h.byName}</td>
                <td className="py-2 text-ink-soft">{h.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TemplateManager({
  operatorName,
  operatorId,
  canManage,
}: {
  operatorName: string
  operatorId: string
  canManage: boolean
}) {
  const { t } = useI18n()
  const [templates, setTemplates] = useState<ResultTemplate[]>(() => loadTemplates())
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function upload(file: File) {
    const ok = /\.(doc|docx|pdf)$/i.test(file.name)
    if (!ok) {
      setError(true)
      return
    }
    setError(false)
    const reader = new FileReader()
    reader.onload = () => {
      const next: ResultTemplate[] = [
        ...templates,
        {
          id: `TPL-${Date.now()}`,
          name: file.name.replace(/\.(doc|docx|pdf)$/i, ""),
          fileName: file.name,
          fileDataUrl: String(reader.result),
          uploadedBy: operatorName,
          uploadedAt: new Date().toISOString(),
        },
      ]
      setTemplates(next)
      saveTemplates(next)
    }
    reader.readAsDataURL(file)
  }

  function remove(id: string) {
    const target = templates.find((x) => x.id === id)
    const next = templates.filter((x) => x.id !== id)
    setTemplates(next)
    saveTemplates(next)
    if (target) {
      logDeletion({
        byUserId: operatorId,
        byName: operatorName,
        objectType: "resultTemplate",
        objectId: id,
        objectLabel: target.name,
      })
    }
  }

  return (
    <div className="rounded-sm border border-hairline bg-card">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-3 px-4 py-3.5 text-start">
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-registrar/25 bg-registrar/5 text-registrar">
          <IconClipboard width={15} height={15} />
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-medium text-ink">{t("templates")}</span>
          <span className="text-xs text-ink-faint">{t("templateHint")}</span>
        </span>
        <IconPlus width={14} height={14} className={`ms-auto text-ink-faint transition-transform ${open ? "rotate-45" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-hairline"
          >
            <div className="flex flex-col gap-3 p-4">
              {canManage && (
                <div className="flex items-center gap-3">
                  <input
                    ref={fileRef}
                    type="file"
                    accept={WORD_PDF}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) upload(f)
                      e.target.value = ""
                    }}
                  />
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="ledger-btn flex items-center gap-1.5 rounded-sm bg-registrar px-3.5 py-2 text-xs font-medium text-card hover:bg-registrar-deep"
                  >
                    <IconPlus width={13} height={13} />
                    {t("uploadTemplate")}
                  </button>
                  {error && <span className="text-xs text-registrar-deep">{t("onlyPdfWord")}</span>}
                </div>
              )}

              {templates.length === 0 ? (
                <p className="flex items-center gap-2 text-xs text-ink-faint">
                  <IconUsers width={13} height={13} />
                  {t("noTemplates")}
                </p>
              ) : (
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="smallcaps text-ink-faint">
                      <th className="py-1.5 text-start font-medium">{t("colName")}</th>
                      <th className="py-1.5 text-start font-medium">{t("colUploadedBy")}</th>
                      <th className="py-1.5 text-end font-medium" aria-label="actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {templates.map((tpl) => (
                      <tr key={tpl.id} className="border-t border-hairline">
                        <td className="py-2">
                          <span className="flex items-center gap-2 text-ink">
                            <IconFile width={14} height={14} className="text-registrar" />
                            {tpl.name}
                          </span>
                        </td>
                        <td className="py-2 text-ink-soft">{tpl.uploadedBy}</td>
                        <td className="py-2 text-end">
                          <span className="inline-flex gap-2">
                            <button
                              onClick={() => downloadStoredFile(tpl.fileDataUrl, tpl.fileName)}
                              className="ledger-btn rounded-sm border border-hairline-strong px-2.5 py-1 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                            >
                              {t("downloadFile")}
                            </button>
                            {canManage && (
                              <button
                                onClick={() => remove(tpl.id)}
                                className="ledger-btn rounded-sm border border-registrar/30 px-2.5 py-1 text-xs text-registrar-deep hover:bg-registrar/5"
                              >
                                {t("deleteTemplate")}
                              </button>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
