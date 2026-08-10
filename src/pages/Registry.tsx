import { Fragment, useEffect, useMemo, useState, type FormEvent } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useI18n, type TKey } from "@/lib/i18n"
import { useAuth } from "@/lib/auth"
import {
  activePatients,
  applyCancellation,
  balanceDue,
  cancellationRecords,
  cashRefundedTotal,
  creditBalance,
  deletedPatients,
  familyMembers,
  fullNameAr,
  fullNameEn,
  generateFileNo,
  loadPatients,
  permanentlyDeletePatient,
  refundableCash,
  removeVisitItem,
  restorePatient,
  savePatients,
  softDeletePatient,
  type CancellationRecord,
  type Patient,
  type Payment,
  type RefundMode,
} from "@/data/patients"
import { appendResultForVisit, loadResults, saveResults } from "@/data/results"
import { logDeletion } from "@/data/deletionLog"
import { translateArabicName, transliterateArabic } from "@/lib/transliterate"
import {
  IconSearch,
  IconCalendar,
  IconPlus,
  IconFile,
  IconChevronDown,
  IconChevronRight,
  IconUsers,
  IconTestTube,
  IconAlert,
  IconTrash,
  IconRestore,
} from "@/icons"
import { StampSeal } from "@/components/StampSeal"
import { VisitPaymentModal } from "@/components/VisitPaymentModal"
import { ReceiptModal } from "@/components/ReceiptModal"

function currency(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

function toDisplayDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
}

export function Registry() {
  const { t, dir, lang } = useI18n()
  const { currentUser } = useAuth()
  const [patients, setPatientsState] = useState<Patient[]>(() => loadPatients())
  const setPatients = (updater: (prev: Patient[]) => Patient[]) => {
    setPatientsState((prev) => {
      const next = updater(prev)
      savePatients(next)
      return next
    })
  }
  const [query, setQuery] = useState("")
  const [visitFilter, setVisitFilter] = useState("")
  const [expanded, setExpanded] = useState<string | null>("PMP2025051900007")
  const [modalMode, setModalMode] = useState<"closed" | "add" | "edit" | "addFamily">("closed")
  const [editTarget, setEditTarget] = useState<Patient | null>(null)
  const [familyParent, setFamilyParent] = useState<Patient | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null)
  const [visitTarget, setVisitTarget] = useState<Patient | null>(null)
  const [receiptTarget, setReceiptTarget] = useState<{ patient: Patient; payment: Payment } | null>(null)
  const [showRecycleBin, setShowRecycleBin] = useState(false)

  const canEdit = currentUser && ["super_admin", "sub_admin", "staff"].includes(currentUser.role)
  const isSuperAdmin = currentUser?.role === "super_admin"
  const active = useMemo(() => activePatients(patients), [patients])
  const trashed = useMemo(() => deletedPatients(patients), [patients])

  const filtered = useMemo(() => {
    const list = active.filter((p) => {
      const q = query.trim().toLowerCase()
      const matchesQuery =
        !q ||
        fullNameEn(p).toLowerCase().includes(q) ||
        fullNameAr(p).includes(q) ||
        p.fileNo.toLowerCase().includes(q) ||
        p.motherName.toLowerCase().includes(q) ||
        p.spouseName.toLowerCase().includes(q)
      const matchesVisit = !visitFilter || p.visitDate === visitFilter
      return matchesQuery && matchesVisit
    })
    // Newest visit date first
    return list.sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime())
  }, [active, query, visitFilter])

  function upsertPatient(patient: Patient) {
    setPatients((prev) => {
      const idx = prev.findIndex((p) => p.fileNo === patient.fileNo)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = patient
        return copy
      }
      return [patient, ...prev]
    })
    setExpanded(patient.parentFileNo ?? patient.fileNo)
    setModalMode("closed")
    setEditTarget(null)
    setFamilyParent(null)
  }

  function deletePatient(fileNo: string) {
    // Normal delete is a soft delete: the record moves to the recycle bin
    // instead of being erased, and the action is written to the audit trail.
    const target = patients.find((p) => p.fileNo === fileNo)
    if (currentUser && target) {
      const byName = lang === "ar" ? currentUser.nameAr : currentUser.nameEn
      setPatients((prev) => softDeletePatient(prev, fileNo, { id: currentUser.id, name: byName }))
      logDeletion({
        byUserId: currentUser.id,
        byName,
        objectType: "patient",
        objectId: fileNo,
        objectLabel: `${fullNameEn(target)} (${fileNo})`,
      })
    }
    setDeleteTarget(null)
    setExpanded(null)
  }

  function restoreFromBin(fileNo: string) {
    setPatients((prev) => restorePatient(prev, fileNo))
  }

  function purgePermanently(fileNo: string) {
    setPatients((prev) => permanentlyDeletePatient(prev, fileNo))
  }

  function openAdd() {
    setEditTarget(null)
    setFamilyParent(null)
    setModalMode("add")
  }

  function openAddFamily(parent: Patient) {
    setEditTarget(null)
    setFamilyParent(parent)
    setModalMode("addFamily")
  }

  function openEdit(p: Patient) {
    setEditTarget(p)
    setFamilyParent(null)
    setModalMode("edit")
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-sm border border-hairline bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <span className={`pointer-events-none absolute inset-y-0 flex items-center text-ink-faint ${dir === "rtl" ? "right-3" : "left-3"}`}>
            <IconSearch width={16} height={16} />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className={`ledger-input w-full rounded-sm py-2.5 text-sm ${dir === "rtl" ? "pe-9 ps-3" : "ps-9 pe-3"}`}
          />
        </div>
        <div className="relative">
          <span className={`pointer-events-none absolute inset-y-0 flex items-center text-ink-faint ${dir === "rtl" ? "right-3" : "left-3"}`}>
            <IconCalendar width={16} height={16} />
          </span>
          <select
            value={visitFilter}
            onChange={(e) => setVisitFilter(e.target.value)}
            className={`ledger-input appearance-none rounded-sm py-2.5 pe-8 text-sm ${dir === "rtl" ? "pe-9 ps-3" : "ps-9 pe-3"}`}
          >
            <option value="">{t("filterVisitDate")}</option>
            {[...new Set(active.map((p) => p.visitDate))]
              .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
              .map((d) => (
                <option key={d} value={d}>
                  {toDisplayDate(d)}
                </option>
              ))}
          </select>
        </div>
        {isSuperAdmin && (
          <button
            onClick={() => setShowRecycleBin(true)}
            className="ledger-btn flex items-center justify-center gap-2 rounded-sm border border-hairline-strong px-3.5 py-2.5 text-sm text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
          >
            <IconTrash width={15} height={15} />
            {t("deletedFiles")}
            {trashed.length > 0 && <span className="smallcaps rounded-full bg-registrar/10 px-1.5 text-registrar-deep">{trashed.length}</span>}
          </button>
        )}
        <button
          onClick={openAdd}
          className="ledger-btn flex items-center justify-center gap-2 rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep"
        >
          <IconPlus width={16} height={16} />
          {t("registerNewPatient")}
        </button>
      </div>

      <p className="smallcaps text-ink-faint">{t("sortByVisit")}</p>

      {/* Table (desktop) */}
      <div className="hidden overflow-hidden rounded-sm border border-hairline bg-card md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="smallcaps border-b border-hairline text-ink-faint">
              <th className="px-4 py-3 text-start font-medium">{t("colFileNo")}</th>
              <th className="px-4 py-3 text-start font-medium">{t("colPatientEn")}</th>
              <th className="px-4 py-3 text-start font-medium">{t("colPatientAr")}</th>
              <th className="px-4 py-3 text-start font-medium">{t("visitDate")}</th>
              <th className="px-4 py-3 text-end font-medium">{t("colBalance")}</th>
              {canEdit && <th className="px-4 py-3 text-end font-medium" aria-label="actions" />}
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const isOpen = expanded === p.fileNo
              const balance = balanceDue(p)
              return (
                <Fragment key={p.fileNo}>
                  <tr
                    onClick={() => setExpanded(isOpen ? null : p.fileNo)}
                    className={`ledger-row border-b border-hairline ${isOpen ? "ledger-row-selected" : ""}`}
                  >
                    <td className="px-4 py-3.5 font-mono text-xs text-ink-soft">
                      <span className="flex items-center gap-1.5">
                        <IconChevronDown
                          width={13}
                          height={13}
                          className={`shrink-0 text-registrar transition-transform ${isOpen ? "rotate-180" : dir === "rtl" ? "-rotate-90" : "rotate-[-90deg]"}`}
                        />
                        {p.fileNo}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      {fullNameEn(p)}
                      {p.parentFileNo && (
                        <span className="ms-2 smallcaps rounded-sm border border-hairline-strong px-1.5 py-0.5 text-[10px] text-ink-faint">
                          {t("memberOf")} {p.parentFileNo}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-arabic text-ink" dir="rtl">
                      {fullNameAr(p)}
                    </td>
                    <td className="px-4 py-3.5 text-ink-soft">{toDisplayDate(p.visitDate)}</td>
                    <td className={`px-4 py-3.5 text-end tabular-nums font-medium ${balance > 0 ? "text-registrar" : "text-ink-soft"}`}>
                      {currency(balance)}
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3.5 text-end">
                        <span className="inline-flex gap-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => openEdit(p)}
                            className="ledger-btn rounded-sm border border-hairline-strong px-2.5 py-1 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                          >
                            {t("editPatient")}
                          </button>
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="ledger-btn rounded-sm border border-registrar/30 px-2.5 py-1 text-xs text-registrar-deep hover:bg-registrar/5"
                          >
                            {t("deletePatient")}
                          </button>
                        </span>
                      </td>
                    )}
                  </tr>
                  <AnimatePresence>
                    {isOpen && (
                      <tr>
                        <td colSpan={canEdit ? 6 : 5} className="border-b border-hairline bg-paper-deep/40 p-0">
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25, ease: "easeOut" }}
                            className="overflow-hidden"
                          >
                            <PatientDetail
                              patient={p}
                              allPatients={active}
                              canEdit={!!canEdit}
                              operatorName={currentUser ? (lang === "ar" ? currentUser.nameAr : currentUser.nameEn) : ""}
                              operatorId={currentUser?.id ?? ""}
                              onUpdate={upsertPatient}
                              onNewVisit={() => setVisitTarget(p)}
                              onReceipt={(payment) => setReceiptTarget({ patient: p, payment })}
                              onAddFamily={() => openAddFamily(p)}
                            />
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </Fragment>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={canEdit ? 6 : 5} className="px-4 py-10 text-center text-sm text-ink-faint">
                  {t("noResults")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Cards (mobile) */}
      <div className="flex flex-col gap-3 md:hidden">
        {filtered.map((p) => {
          const isOpen = expanded === p.fileNo
          const balance = balanceDue(p)
          return (
            <div key={p.fileNo} className="overflow-hidden rounded-sm border border-hairline bg-card">
              <button
                onClick={() => setExpanded(isOpen ? null : p.fileNo)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-xs text-ink-faint">{p.fileNo}</span>
                  <span className="text-sm text-ink">{fullNameEn(p)}</span>
                  <span className="font-arabic text-xs text-ink-soft" dir="rtl">
                    {fullNameAr(p)}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-sm font-medium tabular-nums ${balance > 0 ? "text-registrar" : "text-ink-soft"}`}>
                    {currency(balance)}
                  </span>
                  <IconChevronDown width={14} height={14} className={`text-ink-faint transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </div>
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t border-hairline"
                  >
                    <PatientDetail
                      patient={p}
                      allPatients={active}
                      canEdit={!!canEdit}
                      operatorName={currentUser ? (lang === "ar" ? currentUser.nameAr : currentUser.nameEn) : ""}
                      operatorId={currentUser?.id ?? ""}
                      onUpdate={upsertPatient}
                      onNewVisit={() => setVisitTarget(p)}
                      onReceipt={(payment) => setReceiptTarget({ patient: p, payment })}
                      onAddFamily={() => openAddFamily(p)}
                    />
                    {canEdit && (
                      <div className="flex gap-2 border-t border-hairline px-4 py-3">
                        <button
                          onClick={() => openEdit(p)}
                          className="ledger-btn flex-1 rounded-sm border border-hairline-strong py-2 text-xs text-ink-soft"
                        >
                          {t("editPatient")}
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="ledger-btn flex-1 rounded-sm border border-registrar/30 py-2 text-xs text-registrar-deep"
                        >
                          {t("deletePatient")}
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>

      {modalMode !== "closed" && (
        <PatientFormModal
          patient={modalMode === "edit" ? editTarget : null}
          parent={modalMode === "addFamily" ? familyParent : null}
          existing={patients}
          onClose={() => {
            setModalMode("closed")
            setEditTarget(null)
            setFamilyParent(null)
          }}
          onSubmit={upsertPatient}
        />
      )}

      <AnimatePresence>
        {deleteTarget && (
          <ConfirmDeleteModal
            patient={deleteTarget}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => deletePatient(deleteTarget.fileNo)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRecycleBin && isSuperAdmin && (
          <RecycleBinModal
            patients={trashed}
            onClose={() => setShowRecycleBin(false)}
            onRestore={restoreFromBin}
            onPurge={purgePermanently}
          />
        )}
      </AnimatePresence>

      {visitTarget && (
        <VisitPaymentModal
          patient={visitTarget}
          onClose={() => setVisitTarget(null)}
          onSaved={(updated) => {
            upsertPatient(updated)
            setVisitTarget(null)
            // Create the linked lab result record for this visit.
            const newVisit = updated.visits[0]
            if (newVisit && currentUser) {
              const existing = loadResults(patients)
              saveResults([
                ...existing,
                appendResultForVisit(updated, newVisit, { id: currentUser.id, name: currentUser.nameEn }),
              ])
            }
            // Offer the receipt right away for the payment just recorded.
            const newPayment = updated.payments[updated.payments.length - 1]
            if (newPayment) setReceiptTarget({ patient: updated, payment: newPayment })
          }}
        />
      )}

      {receiptTarget && (
        <ReceiptModal
          patient={receiptTarget.patient}
          payment={receiptTarget.payment}
          allPatients={active}
          onClose={() => setReceiptTarget(null)}
        />
      )}
    </div>
  )
}

interface PatientDetailProps {
  patient: Patient
  allPatients: Patient[]
  canEdit: boolean
  operatorName: string
  operatorId: string
  onUpdate: (next: Patient) => void
  onNewVisit: () => void
  onReceipt: (payment: Payment) => void
  onAddFamily: () => void
}

const REFUND_MODE_KEY: Record<RefundMode, TKey> = {
  full: "refundFull",
  partial: "refundPartial",
  credit: "refundCredit",
}

function PatientDetail({ patient: p, allPatients, canEdit, operatorName, operatorId, onUpdate, onNewVisit, onReceipt, onAddFamily }: PatientDetailProps) {
  const { t } = useI18n()
  const balance = balanceDue(p)
  const paid = p.payments.reduce((s, x) => s + x.amount, 0)
  const refunded = cashRefundedTotal(p)
  const credit = creditBalance(p)
  const refunds = cancellationRecords(p)
  const family = p.parentFileNo ? [] : familyMembers(allPatients, p.fileNo)
  const parent = p.parentFileNo ? allPatients.find((x) => x.fileNo === p.parentFileNo) : null
  const [openVisit, setOpenVisit] = useState<number | null>(null)
  const [cancelTarget, setCancelTarget] = useState<{ visitIdx: number; itemIdx: number } | null>(null)
  const [deleteTestTarget, setDeleteTestTarget] = useState<{ visitIdx: number; itemIdx: number } | null>(null)
  const [cancelSaved, setCancelSaved] = useState(false)

  function flashSaved() {
    setCancelSaved(true)
    window.setTimeout(() => setCancelSaved(false), 3000)
  }

  return (
    <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[132px_1fr]">
      <div className="flex justify-center text-registrar/70 lg:justify-start">
        <StampSeal />
      </div>
      <div className="flex flex-col gap-6">
        {parent && (
          <p className="rounded-sm border border-hairline bg-paper px-3 py-2 text-xs text-ink-soft">
            {t("memberOf")}: <span className="font-medium text-ink">{fullNameEn(parent)}</span>{" "}
            <span className="font-mono text-ink-faint">({parent.fileNo})</span>
          </p>
        )}
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          <Field label={t("dob")} value={p.dob} />
          <Field label={t("gender")} value={p.gender} />
          <Field label={t("mobile")} value={p.mobile} />
          <Field label={t("motherName")} value={p.motherName} />
          <Field label={t("spouseName")} value={p.spouseName} />
          <Field label={t("referredBy")} value={p.referredBy} />
          <Field label={t("bloodGroup")} value={p.bloodGroup} />
          <Field label={t("nationalId")} value={p.nationalId} />
          <Field label={t("occupation")} value={p.occupation} />
          <Field label={t("address")} value={p.address} />
          <Field label={t("allergies")} value={p.allergies} />
          <Field label={t("notes")} value={p.notes} />
        </div>

        {!p.parentFileNo && (
          <>
            <div className="h-px bg-hairline" />
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <span className="smallcaps text-ink-faint">{t("familyMembers")}</span>
                {canEdit && (
                  <button
                    onClick={onAddFamily}
                    className="ledger-btn flex items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 py-1.5 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                  >
                    <IconPlus width={13} height={13} />
                    {t("addFamilyMember")}
                  </button>
                )}
              </div>
              {family.length === 0 ? (
                <p className="text-xs text-ink-faint">{t("noFamily")}</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {family.map((m) => {
                    const mBal = balanceDue(m)
                    return (
                      <div key={m.fileNo} className="flex flex-wrap items-center gap-3 rounded-sm border border-hairline bg-paper px-3 py-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-registrar/10 font-display text-xs text-registrar-deep">
                          {m.firstNameEn.trim()[0] ?? "?"}
                        </span>
                        <span className="text-sm text-ink">{fullNameEn(m)}</span>
                        <span className="font-arabic text-xs text-ink-soft" dir="rtl">
                          {fullNameAr(m)}
                        </span>
                        <span className="font-mono text-[11px] text-ink-faint">{m.fileNo}</span>
                        <span className={`ms-auto text-sm font-medium tabular-nums ${mBal > 0 ? "text-registrar" : "text-ink-soft"}`}>
                          {currency(mBal)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}

        <div className="h-px bg-hairline" />

        {/* Payments */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="smallcaps text-ink-faint">{t("paymentHistory")}</span>
            <div className="flex items-center gap-5 text-sm">
              <span className="text-ink-soft">
                {t("totalCharged")}: <span className="font-medium tabular-nums text-ink">{currency(p.totalCharged)}</span>
              </span>
              <span className="text-ink-soft">
                {t("amountPaid")}: <span className="font-medium tabular-nums text-ink">{currency(paid)}</span>
              </span>
              {refunded > 0 && (
                <span className="text-ink-soft">
                  {t("refunded")}: <span className="font-medium tabular-nums text-ink">{currency(refunded)}</span>
                </span>
              )}
              {credit > 0 && (
                <span className="text-ink-soft">
                  {t("creditBalance")}: <span className="font-medium tabular-nums text-ink">{currency(credit)}</span>
                </span>
              )}
              <span className="text-ink-soft">
                {t("colBalance")}:{" "}
                <span className={`font-medium tabular-nums ${balance > 0 ? "text-registrar" : "text-ink"}`}>{currency(balance)}</span>
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="smallcaps text-ink-faint">
                  <th className="py-1.5 text-start font-medium">{t("colDate")}</th>
                  <th className="py-1.5 text-start font-medium">{t("colReceiptNo")}</th>
                  <th className="py-1.5 text-start font-medium">{t("colMethod")}</th>
                  <th className="py-1.5 text-end font-medium">{t("colAmount")}</th>
                  <th className="py-1.5 text-end font-medium" aria-label="receipt" />
                </tr>
              </thead>
              <tbody>
                {p.payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-2 text-ink-faint">
                      —
                    </td>
                  </tr>
                ) : (
                  p.payments.map((pay, i) => (
                    <tr key={i} className="border-t border-hairline">
                      <td className="py-2 text-ink-soft">{pay.date}</td>
                      <td className="py-2 font-mono text-xs text-ink-soft">{pay.receiptNo}</td>
                      <td className="py-2 text-ink-soft">{pay.method}</td>
                      <td className="py-2 text-end tabular-nums text-ink">{currency(pay.amount)}</td>
                      <td className="py-2 text-end">
                        <button
                          onClick={() => onReceipt(pay)}
                          className="ledger-btn inline-flex items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 py-1 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                        >
                          <IconFile width={12} height={12} />
                          {t("printReceipt")}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {cancelSaved && (
          <p className="rounded-sm border border-emerald-700/30 bg-emerald-700/5 px-3 py-2 text-xs text-emerald-800" role="status">
            {t("cancellationSaved")}
          </p>
        )}

        {refunds.length > 0 && (
          <>
            <div className="h-px bg-hairline" />
            <div className="flex flex-col gap-3">
              <span className="smallcaps text-ink-faint">{t("refundsTitle")}</span>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="smallcaps text-ink-faint">
                      <th className="py-1.5 text-start font-medium">{t("colDate")}</th>
                      <th className="py-1.5 text-start font-medium">{t("colTests")}</th>
                      <th className="py-1.5 text-start font-medium">{t("colRefundMode")}</th>
                      <th className="py-1.5 text-start font-medium">{t("colReason")}</th>
                      <th className="py-1.5 text-start font-medium">{t("colOperator")}</th>
                      <th className="py-1.5 text-end font-medium">{t("colAmount")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refunds.map(({ item, record }, i) => (
                      <tr key={i} className="border-t border-hairline">
                        <td className="py-2 text-ink-soft">{record.date}</td>
                        <td className="py-2 text-ink">{item.nameEn}</td>
                        <td className="py-2 text-ink-soft">{t(REFUND_MODE_KEY[record.mode])}</td>
                        <td className="py-2 text-ink-soft">{record.reason}</td>
                        <td className="py-2 text-ink-soft">{record.by}</td>
                        <td className="py-2 text-end tabular-nums text-ink">{currency(record.amountIqd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        <div className="h-px bg-hairline" />

        <div className="flex flex-col gap-3">
          <span className="smallcaps text-ink-faint">{t("recentVisits")}</span>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="smallcaps text-ink-faint">
                  <th className="py-1.5 text-start font-medium">{t("colDate")}</th>
                  <th className="py-1.5 text-start font-medium">{t("colTests")}</th>
                  <th className="py-1.5 text-start font-medium">{t("colOrderedBy")}</th>
                  <th className="py-1.5 text-end font-medium">{t("colResultStatus")}</th>
                  <th className="py-1.5 font-medium" aria-label="items" />
                </tr>
              </thead>
              <tbody>
                {p.visits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-2 text-ink-faint">
                      —
                    </td>
                  </tr>
                ) : (
                  p.visits.map((v, i) => {
                    const hasItems = (v.items?.length ?? 0) > 0
                    const isOpen = openVisit === i
                    return (
                      <Fragment key={i}>
                        <tr className="border-t border-hairline">
                          <td className="py-2 text-ink-soft">{v.date}</td>
                          <td className="py-2 text-ink">{v.tests || "—"}</td>
                          <td className="py-2 text-ink-soft">{v.orderedBy}</td>
                          <td className="py-2 text-end">
                            <span
                              className={`smallcaps rounded-sm border px-2 py-0.5 ${
                                v.status === "Completed"
                                  ? "border-registrar/25 text-registrar-deep"
                                  : "border-hairline-strong text-ink-faint"
                              }`}
                            >
                              {v.status}
                            </span>
                          </td>
                          <td className="py-2 text-end">
                            {hasItems && (
                              <button
                                onClick={() => setOpenVisit(isOpen ? null : i)}
                                className="ledger-btn inline-flex items-center gap-1 rounded-sm border border-hairline-strong px-2 py-1 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                                aria-expanded={isOpen}
                              >
                                <IconChevronRight width={12} height={12} className={`transition-transform ${isOpen ? "rotate-90" : ""}`} />
                                {t("manageTests")}
                              </button>
                            )}
                          </td>
                        </tr>
                        {isOpen && hasItems && (
                          <tr className="border-t border-hairline bg-paper-deep/30">
                            <td colSpan={5} className="px-3 py-3">
                              <div className="flex flex-col gap-2">
                                {v.items!.map((item, ii) => (
                                  <div
                                    key={ii}
                                    className={`flex flex-wrap items-center gap-3 rounded-sm border px-3 py-2 ${
                                      item.cancelled ? "border-hairline bg-paper-deep/40" : "border-hairline bg-card"
                                    }`}
                                  >
                                    <div className="flex min-w-0 flex-1 flex-col">
                                      <span className={`truncate text-sm ${item.cancelled ? "text-ink-faint line-through" : "text-ink"}`}>
                                        {item.nameEn}
                                      </span>
                                      <span className="font-arabic text-xs text-ink-faint" dir="rtl">
                                        {item.nameAr}
                                      </span>
                                      {item.cancellation && (
                                        <span className="mt-0.5 text-xs text-ink-faint">
                                          {t(REFUND_MODE_KEY[item.cancellation.mode])} · {currency(item.cancellation.amountIqd)} IQD ·{" "}
                                          {item.cancellation.reason}
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-sm tabular-nums text-ink-soft">{currency(item.priceIqd)}</span>
                                    {item.cancelled ? (
                                      <span className="smallcaps rounded-sm border border-registrar/40 px-2 py-0.5 text-registrar-deep">
                                        {t("cancelledTag")}
                                      </span>
                                    ) : (
                                      <span className="smallcaps rounded-sm border border-hairline-strong px-2 py-0.5 text-ink-faint">
                                        {t("activeTag")}
                                      </span>
                                    )}
                                    {canEdit && (
                                      <span className="flex items-center gap-2">
                                        {!item.cancelled && (
                                          <button
                                            onClick={() => setCancelTarget({ visitIdx: i, itemIdx: ii })}
                                            className="ledger-btn rounded-sm border border-hairline-strong px-2.5 py-1 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                                          >
                                            {t("markCancelled")}
                                          </button>
                                        )}
                                        <button
                                          onClick={() => setDeleteTestTarget({ visitIdx: i, itemIdx: ii })}
                                          className="ledger-btn rounded-sm border border-registrar/30 px-2.5 py-1 text-xs text-registrar-deep hover:bg-registrar/5"
                                        >
                                          {t("deleteTest")}
                                        </button>
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3">
            {canEdit && (
              <button
                onClick={onNewVisit}
                className="ledger-btn flex items-center gap-2 rounded-sm bg-registrar px-3.5 py-2 text-sm font-medium text-card hover:bg-registrar-deep"
              >
                <IconTestTube width={15} height={15} />
                {t("newVisitPayment")}
              </button>
            )}
            <button
              title="Planned for the next iteration"
              className="ledger-btn flex items-center gap-2 rounded-sm border border-registrar/40 px-3.5 py-2 text-sm text-registrar-deep hover:bg-registrar/5"
            >
              <IconFile width={15} height={15} />
              {t("openFullFile")}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {cancelTarget && p.visits[cancelTarget.visitIdx]?.items?.[cancelTarget.itemIdx] && (
          <CancelTestModal
            patient={p}
            visitIdx={cancelTarget.visitIdx}
            itemIdx={cancelTarget.itemIdx}
            operatorName={operatorName}
            onClose={() => setCancelTarget(null)}
            onSaved={(next) => {
              onUpdate(next)
              setCancelTarget(null)
              flashSaved()
            }}
          />
        )}
        {deleteTestTarget && p.visits[deleteTestTarget.visitIdx]?.items?.[deleteTestTarget.itemIdx] && (
          <DeleteTestModal
            patient={p}
            visitIdx={deleteTestTarget.visitIdx}
            itemIdx={deleteTestTarget.itemIdx}
            onClose={() => setDeleteTestTarget(null)}
            onConfirm={() => {
              const item = p.visits[deleteTestTarget.visitIdx].items![deleteTestTarget.itemIdx]
              logDeletion({
                byUserId: operatorId,
                byName: operatorName,
                objectType: "visitTestItem",
                objectId: `${p.fileNo}|${p.visits[deleteTestTarget.visitIdx].date}|${item.nameEn}`,
                objectLabel: `${item.nameEn} — ${fullNameEn(p)} (${p.fileNo})`,
              })
              onUpdate(removeVisitItem(p, deleteTestTarget.visitIdx, deleteTestTarget.itemIdx))
              setDeleteTestTarget(null)
              flashSaved()
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="smallcaps text-ink-faint">{label}</span>
      <span className="text-sm text-ink">{value}</span>
    </div>
  )
}

const todayDisplay = () =>
  new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })

interface CancelTestModalProps {
  patient: Patient
  visitIdx: number
  itemIdx: number
  operatorName: string
  onClose: () => void
  onSaved: (next: Patient) => void
}

function CancelTestModal({ patient, visitIdx, itemIdx, operatorName, onClose, onSaved }: CancelTestModalProps) {
  const { t, dir } = useI18n()
  const item = patient.visits[visitIdx].items![itemIdx]
  const cashCap = refundableCash(patient)
  const [reason, setReason] = useState("")
  const [mode, setMode] = useState<RefundMode>("full")
  const [amount, setAmount] = useState(String(item.priceIqd))
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!reason.trim()) {
      setError(t("refundNeedReason"))
      return
    }
    const value = Number(amount)
    if (!Number.isFinite(value) || value < 0) {
      setError(t("refundCapItem"))
      return
    }
    // Only this cancelled item's own price is refundable.
    if (value > item.priceIqd) {
      setError(t("refundCapItem"))
      return
    }
    // Cash refunds may never exceed what the patient actually paid.
    if (mode !== "credit" && value > cashCap) {
      setError(`${t("refundCapCash")} (${t("refunded")}: ≤ ${currency(cashCap)} IQD)`)
      return
    }
    const record: CancellationRecord = {
      date: todayDisplay(),
      reason: reason.trim(),
      mode,
      amountIqd: value,
      by: operatorName,
    }
    onSaved(applyCancellation(patient, visitIdx, itemIdx, record))
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 14 }}
        onClick={(e) => e.stopPropagation()}
        dir={dir}
        className="w-full max-w-md rounded-sm border border-hairline bg-card"
      >
        <div className="border-b border-hairline px-6 py-4">
          <h2 className="font-display text-xl text-ink">{t("markCancelled")}</h2>
          <p className="mt-0.5 text-xs text-ink-faint">
            {item.nameEn} · {currency(item.priceIqd)} IQD
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-6 py-5">
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("cancelReason")}</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="ledger-input rounded-sm px-3 py-2 text-sm"
              autoFocus
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("refundMode")}</span>
            <div className="grid grid-cols-3 gap-2">
              {(["full", "partial", "credit"] as RefundMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m)
                    if (m !== "partial") setAmount(String(item.priceIqd))
                  }}
                  className={`ledger-btn rounded-sm border px-2 py-2 text-xs ${
                    mode === m
                      ? "border-registrar bg-registrar text-card"
                      : "border-hairline-strong text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                  }`}
                >
                  {t(REFUND_MODE_KEY[m])}
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("refundAmount")}</span>
            <input
              type="number"
              min={0}
              max={item.priceIqd}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="ledger-input rounded-sm px-3 py-2 text-sm tabular-nums"
            />
            <span className="text-xs text-ink-faint">
              {t("actualPrice")}: {currency(item.priceIqd)} · {t("refunded")} ≤ {currency(cashCap)} IQD
            </span>
          </label>

          {error && (
            <p className="rounded-sm border border-registrar/30 bg-registrar/5 px-3 py-2 text-xs text-registrar-deep" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
              {t("cancel")}
            </button>
            <button type="submit" className="ledger-btn rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep">
              {t("confirm")}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

interface DeleteTestModalProps {
  patient: Patient
  visitIdx: number
  itemIdx: number
  onClose: () => void
  onConfirm: () => void
}

function DeleteTestModal({ patient, visitIdx, itemIdx, onClose, onConfirm }: DeleteTestModalProps) {
  const { t, dir } = useI18n()
  const item = patient.visits[visitIdx].items![itemIdx]
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 14 }}
        onClick={(e) => e.stopPropagation()}
        dir={dir}
        className="w-full max-w-sm rounded-sm border border-hairline bg-card p-6"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
            <IconAlert width={20} height={20} />
          </span>
          <h2 className="font-display text-lg text-ink">{t("deleteTest")}</h2>
        </div>
        <p className="mt-3 text-sm text-ink-soft">{item.nameEn}</p>
        <p className="mt-2 text-xs text-ink-faint">{t("confirmDeleteTest")}</p>
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
            {t("cancel")}
          </button>
          <button onClick={onConfirm} className="ledger-btn rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep">
            {t("confirm")}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

interface PatientFormProps {
  patient: Patient | null
  /** When set, the form registers a family member under this main patient. */
  parent?: Patient | null
  existing: Patient[]
  onClose: () => void
  onSubmit: (p: Patient) => void
}

function PatientFormModal({ patient, parent, existing, onClose, onSubmit }: PatientFormProps) {
  const { t, dir } = useI18n()
  const isEdit = !!patient

  const [firstNameAr, setFirstNameAr] = useState(patient?.firstNameAr ?? "")
  const [lastNameAr, setLastNameAr] = useState(patient?.lastNameAr ?? parent?.lastNameAr ?? "")
  const [firstNameEn, setFirstNameEn] = useState(patient?.firstNameEn ?? "")
  const [lastNameEn, setLastNameEn] = useState(patient?.lastNameEn ?? parent?.lastNameEn ?? "")
  const [motherName, setMotherName] = useState(patient?.motherName ?? "")
  const [spouseName, setSpouseName] = useState(patient?.spouseName ?? "")
  const [dob, setDob] = useState(patient?.dob ?? "")
  const [visitDate, setVisitDate] = useState(
    patient?.visitDate ? new Date(patient.visitDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
  )
  const [referredBy, setReferredBy] = useState(patient?.referredBy ?? parent?.referredBy ?? "")
  const [gender, setGender] = useState<"Male" | "Female">(patient?.gender ?? "Male")
  const [mobile, setMobile] = useState(patient?.mobile ?? parent?.mobile ?? "")
  const [totalCharged, setTotalCharged] = useState(String(patient?.totalCharged ?? 0))
  const [enEdited, setEnEdited] = useState(isEdit || !!parent)

  // Auto-translate Arabic names into English as the staff type.
  useEffect(() => {
    if (enEdited) return
    const ar = [firstNameAr, lastNameAr].filter(Boolean).join(" ")
    if (!ar.trim()) {
      setFirstNameEn("")
      setLastNameEn("")
      return
    }
    // quick local transliteration immediately
    const quick = transliterateArabic(ar).split(" ")
    setFirstNameEn(quick[0] ?? "")
    setLastNameEn(quick.slice(1).join(" ") ?? "")
    const handle = window.setTimeout(async () => {
      const translated = await translateArabicName(ar)
      const parts = translated.split(" ")
      if (!enEdited) {
        setFirstNameEn(parts[0] ?? "")
        setLastNameEn(parts.slice(1).join(" ") ?? "")
      }
    }, 600)
    return () => window.clearTimeout(handle)
  }, [firstNameAr, lastNameAr, enEdited])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!firstNameAr.trim()) return
    const fileNo = isEdit ? patient.fileNo : generateFileNo(visitDate, existing)
    const next: Patient = {
      fileNo,
      parentFileNo: patient?.parentFileNo ?? parent?.fileNo,
      firstNameAr: firstNameAr.trim(),
      lastNameAr: lastNameAr.trim(),
      firstNameEn: firstNameEn.trim(),
      lastNameEn: lastNameEn.trim(),
      motherName: motherName.trim() || "-",
      spouseName: spouseName.trim() || "-",
      dob: dob.trim() ? toDisplayDate(dob) : "-",
      visitDate: toDisplayDate(visitDate),
      referredBy: referredBy.trim() || "-",
      gender,
      mobile: mobile.trim() || "-",
      email: patient?.email ?? "-",
      address: patient?.address ?? parent?.address ?? "-",
      bloodGroup: patient?.bloodGroup ?? "-",
      nationalId: patient?.nationalId ?? "-",
      occupation: patient?.occupation ?? "-",
      allergies: patient?.allergies ?? "None recorded",
      notes: patient?.notes ?? "-",
      totalCharged: Number(totalCharged) || 0,
      payments: patient?.payments ?? [],
      visits: patient?.visits ?? [],
    }
    onSubmit(next)
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4 py-8" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-sm border border-hairline bg-card p-6"
        dir={dir}
      >
        <h2 className="font-display text-xl text-ink">
          {isEdit ? t("editPatient") : parent ? t("addFamilyMember") : t("registerNewPatient")}
        </h2>
        {parent && (
          <p className="mt-1 text-xs text-ink-soft">
            {t("memberOf")}: <span className="font-medium">{fullNameEn(parent)}</span>{" "}
            <span className="font-mono text-ink-faint">({parent.fileNo})</span>
          </p>
        )}
        {!isEdit && !parent && <p className="mt-1 text-xs text-ink-faint">{t("autoFileno")}</p>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("firstNameAr")}</span>
            <input
              value={firstNameAr}
              onChange={(e) => {
                setFirstNameAr(e.target.value)
                if (!isEdit) setEnEdited(false)
              }}
              dir="rtl"
              className="ledger-input rounded-sm px-3 py-2.5 text-sm font-arabic"
              autoFocus
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("lastNameAr")}</span>
            <input
              value={lastNameAr}
              onChange={(e) => {
                setLastNameAr(e.target.value)
                if (!isEdit) setEnEdited(false)
              }}
              dir="rtl"
              className="ledger-input rounded-sm px-3 py-2.5 text-sm font-arabic"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("firstNameEn")}</span>
            <input
              value={firstNameEn}
              onChange={(e) => {
                setFirstNameEn(e.target.value)
                setEnEdited(true)
              }}
              className="ledger-input rounded-sm px-3 py-2.5 text-sm"
            />
            {!enEdited && <span className="text-[11px] text-ink-faint">{t("autoTranslate")}</span>}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("lastNameEn")}</span>
            <input
              value={lastNameEn}
              onChange={(e) => {
                setLastNameEn(e.target.value)
                setEnEdited(true)
              }}
              className="ledger-input rounded-sm px-3 py-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("motherName")}</span>
            <input value={motherName} onChange={(e) => setMotherName(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("spouseName")}</span>
            <input value={spouseName} onChange={(e) => setSpouseName(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("dob")}</span>
            <input type="date" value={dob ? new Date(dob).toISOString().slice(0, 10) : ""} onChange={(e) => setDob(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("visitDate")}</span>
            <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("referredBy")}</span>
            <input value={referredBy} onChange={(e) => setReferredBy(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("gender")}</span>
            <select value={gender} onChange={(e) => setGender(e.target.value as "Male" | "Female")} className="ledger-input rounded-sm px-3 py-2.5 text-sm">
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("mobile")}</span>
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("totalCharged")}</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={totalCharged}
              onChange={(e) => setTotalCharged(e.target.value)}
              className="ledger-input rounded-sm px-3 py-2.5 text-sm"
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
            {t("cancel")}
          </button>
          <button type="submit" className="ledger-btn rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep">
            {isEdit ? t("save") : t("registerNewPatient")}
          </button>
        </div>
      </motion.form>
    </div>
  )
}

function ConfirmDeleteModal({
  patient,
  onCancel,
  onConfirm,
}: {
  patient: Patient
  onCancel: () => void
  onConfirm: () => void
}) {
  const { t, dir } = useI18n()
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4" onClick={onCancel}>
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        dir={dir}
        className="w-full max-w-sm rounded-sm border border-hairline bg-card p-6"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
            <IconUsers width={18} height={18} />
          </span>
          <div>
            <h3 className="font-display text-lg text-ink">{t("deletePatient")}</h3>
            <p className="text-xs text-ink-faint">{fullNameEn(patient)}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-ink-soft">{t("confirmDeleteToBin")}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onCancel} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
            {t("cancel")}
          </button>
          <button onClick={onConfirm} className="ledger-btn rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep">
            {t("confirm")}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

interface RecycleBinModalProps {
  patients: Patient[]
  onClose: () => void
  onRestore: (fileNo: string) => void
  onPurge: (fileNo: string) => void
}

/** Deleted patient files: viewable and permanently purgeable by the super admin only. */
function RecycleBinModal({ patients, onClose, onRestore, onPurge }: RecycleBinModalProps) {
  const { t, dir } = useI18n()
  const [purgeTarget, setPurgeTarget] = useState<Patient | null>(null)

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        dir={dir}
        className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-sm border border-hairline bg-card"
      >
        <div className="flex items-center gap-3 border-b border-hairline px-6 py-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
            <IconTrash width={18} height={18} />
          </span>
          <h2 className="font-display text-xl text-ink">{t("deletedFiles")}</h2>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {patients.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-faint">{t("deletedFilesEmpty")}</p>
          ) : (
            <div className="flex flex-col divide-y divide-hairline">
              {patients.map((p) => (
                <div key={p.fileNo} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex flex-col">
                    <span className="text-sm text-ink">{fullNameEn(p)}</span>
                    <span className="font-mono text-xs text-ink-faint">{p.fileNo}</span>
                    <span className="mt-0.5 text-xs text-ink-faint">
                      {t("deletedBy")}: {p.deletion?.byName} · {p.deletion?.at ? new Date(p.deletion.at).toLocaleString() : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onRestore(p.fileNo)}
                      className="ledger-btn flex items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 py-1.5 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                    >
                      <IconRestore width={13} height={13} />
                      {t("restorePatient")}
                    </button>
                    <button
                      onClick={() => setPurgeTarget(p)}
                      className="ledger-btn rounded-sm border border-registrar/30 px-2.5 py-1.5 text-xs text-registrar-deep hover:bg-registrar/5"
                    >
                      {t("permanentDelete")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-hairline px-6 py-4">
          <button onClick={onClose} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
            {t("cancel")}
          </button>
        </div>
      </motion.div>

      {purgeTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 px-4" onClick={() => setPurgeTarget(null)}>
          <div onClick={(e) => e.stopPropagation()} dir={dir} className="w-full max-w-sm rounded-sm border border-hairline bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
                <IconAlert width={18} height={18} />
              </span>
              <h3 className="font-display text-lg text-ink">{t("permanentDelete")}</h3>
            </div>
            <p className="mt-4 text-sm text-ink-soft">{t("confirmPermanentDelete")}</p>
            <p className="mt-1 text-xs text-ink-faint">
              {fullNameEn(purgeTarget)} · {purgeTarget.fileNo}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setPurgeTarget(null)} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
                {t("cancel")}
              </button>
              <button
                onClick={() => {
                  onPurge(purgeTarget.fileNo)
                  setPurgeTarget(null)
                }}
                className="ledger-btn rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep"
              >
                {t("permanentDelete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
