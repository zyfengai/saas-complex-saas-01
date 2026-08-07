import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { CancelChargeModal } from "@/components/CancelChargeModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LabelModal } from "@/components/LabelModal";
import { PatientFormModal } from "@/components/PatientFormModal";
import { ReceiptModal } from "@/components/ReceiptModal";
import { Toast } from "@/components/Toast";
import { TrashPanel } from "@/components/TrashPanel";
import { VisitModal } from "@/components/VisitModal";
import { useI18n } from "@/i18n";
import { IconChevronDown, IconPlus, IconSearch, IconTrash } from "@/icons";
import { formatAmount, formatFigure } from "@/lib/money";
import { PatientRecord } from "@/sections/PatientRecord";
import { useReceiptConfig } from "@/data/receiptConfig";
import { useResults } from "@/data/results";
import { paidFor, useSettlements } from "@/data/settlements";
import {
  balanceOf,
  fullName,
  groupHouseholds,
  membersOf,
  searchPatients,
  usePatients,
  type Patient,
  type PatientDraft,
  type PatientPayment,
  type VisitDraft,
} from "@/data/patients";

const ROW_GRID =
  "grid-cols-2 gap-x-5 gap-y-1 sm:grid-cols-[10.5rem_minmax(0,1fr)_8rem_8rem_1.5rem] sm:items-baseline sm:gap-6";

type Row = { patient: Patient; head: Patient | null };

export function Patients() {
  const { t, lang, date, num } = useI18n();
  const { can, user, pinRef } = useAuth();
  const {
    patients,
    deleted,
    create,
    update,
    remove,
    restore,
    purge,
    cancelCharge,
    removeCharge,
    addVisit,
  } = usePatients();
  const { config: receiptConfig } = useReceiptConfig();
  const { payments: supplierPayments, dropCharge: dropSupplier } =
    useSettlements();
  const { resultFor, dropCharge: dropResult } = useResults();

  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [formFor, setFormFor] = useState<Patient | null>(null);
  const [memberOf, setMemberOf] = useState<Patient | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [visitFor, setVisitFor] = useState<Patient | null>(null);
  const [visitOpen, setVisitOpen] = useState(false);
  const [deleteFor, setDeleteFor] = useState<Patient | null>(null);
  const [cancelFor, setCancelFor] = useState<{
    patientId: string;
    chargeId: string;
  } | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [dropFor, setDropFor] = useState<{
    patient: Patient;
    chargeId: string;
  } | null>(null);
  const [receiptFor, setReceiptFor] = useState<{
    patient: Patient;
    payment: PatientPayment;
  } | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [labelFor, setLabelFor] = useState<Patient | null>(null);
  const [labelOpen, setLabelOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const canManage = can("patients.manage");
  const canBook = can("orders.create");
  const canCollect = can("payments.collect");
  const canSeeLabPrice = can("suppliers.view");
  // The deleted file and the permanent delete are Admin Ibrahim's alone.
  const canArchive = can("security.manage");

  /** Who is doing this, for the deletion log. The PIN itself is never stored. */
  const operator = useMemo(
    () => ({
      name: user?.name ?? "",
      nameAr: user?.nameAr ?? "",
      role: user?.role ?? "",
      pinRef: pinRef || "----",
    }),
    [user, pinRef],
  );

  // Families stay together in the ledger: the patient a household was opened
  // under, then everyone filed beneath them.
  const rows = useMemo<Row[]>(() => {
    const visible = searchPatients(patients, query);
    return groupHouseholds(patients, visible).flatMap((house) => [
      { patient: house.main, head: null },
      ...house.members.map((member) => ({
        patient: member,
        head: house.main,
      })),
    ]);
  }, [patients, query]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  if (!can("patients.view")) {
    return (
      <section className="py-20">
        <p className="text-ink-soft text-[16px]">{t.common.notAllowed}</p>
      </section>
    );
  }

  const submit = (draft: PatientDraft) => {
    if (formFor) {
      update(formFor.id, draft);
      showNotice(t.patients.updated);
    } else {
      const created = create(draft);
      setOpenId(created.id);
      showNotice(`${t.patients.created} — ${created.id}`);
    }
  };

  // The modal reads from the live list so the duplicate-receipt check always
  // sees what was booked a moment ago.
  const visitPatient = visitFor
    ? (patients.find((entry) => entry.id === visitFor.id) ?? null)
    : null;

  // Same for the receipt: cancelling a test with the slip open must drop it.
  const receiptPatient = receiptFor
    ? (patients.find((entry) => entry.id === receiptFor.patient.id) ?? null)
    : null;

  // The cancellation form quotes live figures, so it reads the record back out
  // of the list rather than holding a copy taken when the row was opened.
  const cancelPatient = cancelFor
    ? (patients.find((entry) => entry.id === cancelFor.patientId) ?? null)
    : null;
  const cancelCharge_ =
    cancelPatient && cancelFor
      ? (cancelPatient.charges.find((line) => line.id === cancelFor.chargeId) ??
        null)
      : null;

  // Deleting outright reaches beyond the patient record, so the confirmation
  // spells out what else is about to go with it.
  const dropDetail = (() => {
    if (!dropFor) return undefined;
    const charge = dropFor.patient.charges.find(
      (line) => line.id === dropFor.chargeId,
    );
    if (!charge) return undefined;
    const parts = [
      `${charge.code} · ${lang === "ar" ? charge.nameAr : charge.name}`,
    ];
    const toLab = paidFor(dropFor.chargeId, supplierPayments);
    if (toLab > 0) {
      parts.push(`${t.charge.deleteSupplier}: ${formatAmount(toLab, "IQD")}`);
    }
    if (resultFor(dropFor.chargeId)) parts.push(t.charge.deleteResult);
    return parts.join("\n");
  })();

  const submitVisit = (visit: VisitDraft) => {
    const result = addVisit(visitFor?.id ?? "", visit);
    if (result.ok) {
      // Back to the patient just handled, ready for the next step.
      if (visitFor) setOpenId(visitFor.id);
      showNotice(
        result.receiptNo
          ? `${t.visit.savedWithReceipt} ${result.receiptNo}`
          : t.visit.saved,
      );
    }
    return result;
  };

  return (
    <section className="py-8 md:py-12">
      <div className="border-line flex flex-wrap items-end justify-between gap-4 border-b pb-6">
        <div>
          <h2 className="font-display text-[30px] leading-none sm:text-[36px]">
            {t.patients.title}
          </h2>
          <p className="text-ink-soft tnum mt-2 text-[14px]">
            {num(rows.length)} {t.patients.resultCount}
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-3">
            {canArchive && (
              <button
                type="button"
                onClick={() => setTrashOpen(true)}
                className="border-line hover:border-ink flex items-center gap-2.5 border px-4 py-3.5 text-[15px] transition-colors duration-200"
              >
                <IconTrash width={16} height={16} />
                {t.archive.open}
                {deleted.length > 0 && (
                  <span className="bg-clay text-paper -my-1 px-1.5 py-0.5 text-[12px] tabular-nums">
                    {deleted.length}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFormFor(null);
                setMemberOf(null);
                setFormOpen(true);
              }}
              className="bg-ink text-paper hover:bg-clay flex items-center gap-2.5 px-5 py-3.5 text-[15px] transition-colors duration-200"
            >
              <IconPlus width={16} height={16} />
              {t.patients.register}
            </button>
          </div>
        )}
      </div>

      <div className="mt-6">
        <label
          htmlFor="patient-search"
          className="label-caps text-ink-soft block"
        >
          {t.patients.searchLabel}
        </label>
        <div className="relative mt-2">
          <span className="text-ink-faint pointer-events-none absolute inset-y-0 start-4 flex items-center">
            <IconSearch width={18} height={18} />
          </span>
          <input
            id="patient-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.patients.searchPlaceholder}
            autoComplete="off"
            className="border-line focus:border-ink bg-paper placeholder:text-ink-faint/70 h-13 w-full border ps-12 pe-4 text-[16px] transition-colors duration-150"
          />
        </div>
      </div>

      <div className="border-line mt-8 border-t">
        <div
          className={`border-line hidden border-b px-5 py-3 sm:grid sm:px-8 ${ROW_GRID}`}
        >
          <span className="label-caps text-ink-soft">{t.patients.number}</span>
          <span className="label-caps text-ink-soft sm:order-2">
            {lang === "ar" ? t.patients.nameArabic : t.patients.nameEnglish}
          </span>
          <span className="label-caps text-ink-soft sm:order-3">
            {t.patients.visitDate}
          </span>
          <span className="label-caps text-ink-soft text-end sm:order-4">
            {t.patients.balance}
          </span>
          <span className="sm:order-5" aria-hidden="true" />
        </div>

        {rows.length === 0 ? (
          <div className="px-5 py-16 text-center sm:px-8">
            <p className="text-[17px]">
              {patients.length === 0
                ? t.patients.emptyRoster
                : t.patients.noResults}
            </p>
            {patients.length > 0 && (
              <p className="text-ink-faint mt-2 text-[14px]">
                {t.patients.noResultsHint}
              </p>
            )}
          </div>
        ) : (
          <ul>
            {rows.map(({ patient, head }) => {
              const expanded = openId === patient.id;
              const primary = fullName(patient, lang);
              const secondary = fullName(patient, lang === "ar" ? "en" : "ar");

              return (
                <li
                  key={patient.id}
                  className={[
                    "border-line-soft border-b last:border-b-0",
                    head ? "bg-paper-sunk/40" : "",
                  ].join(" ")}
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenId(expanded ? null : patient.id)}
                    className={[
                      "grid w-full rounded-none px-5 py-4 text-start transition-colors duration-150 sm:px-8",
                      head ? "sm:ps-14" : "",
                      ROW_GRID,
                      expanded ? "bg-paper-deep" : "hover:bg-paper-deep",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "tnum text-[14px] tracking-[0.1em] whitespace-nowrap sm:text-[15px]",
                        expanded ? "text-clay" : "text-ink-soft",
                      ].join(" ")}
                    >
                      {patient.id}
                    </span>
                    <span className="tnum text-clay text-end text-[16px] whitespace-nowrap sm:order-4">
                      {formatFigure(balanceOf(patient), "IQD")}
                    </span>
                    <span className="min-w-0 truncate text-[17px] sm:order-2">
                      {head && (
                        <span className="label-caps text-ink-faint border-line me-2 border px-1.5 py-0.5 align-middle text-[10px]">
                          {t.family.badge}
                        </span>
                      )}
                      {primary || secondary}
                      {primary && secondary && (
                        <span className="text-ink-faint ms-2 text-[14px]">
                          {secondary}
                        </span>
                      )}
                    </span>
                    <span className="tnum text-ink-soft text-end text-[14px] whitespace-nowrap sm:order-3 sm:text-start sm:text-[15px]">
                      {date(patient.visitDate)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-ink-faint hidden justify-end sm:order-5 sm:flex"
                    >
                      <IconChevronDown
                        width={16}
                        height={16}
                        className={[
                          "transition-transform duration-200",
                          expanded ? "rotate-180" : "",
                        ].join(" ")}
                      />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: 0.26,
                          ease: [0.22, 0.61, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <PatientRecord
                          patient={patient}
                          members={membersOf(patients, patient.id)}
                          head={head}
                          canManage={canManage}
                          canBook={canBook}
                          canSeeLabPrice={canSeeLabPrice}
                          onEdit={() => {
                            setFormFor(patient);
                            setMemberOf(null);
                            setFormOpen(true);
                          }}
                          onDelete={() => setDeleteFor(patient)}
                          onAddVisit={() => {
                            setVisitFor(patient);
                            setVisitOpen(true);
                          }}
                          onAddMember={() => {
                            setFormFor(null);
                            setMemberOf(patient);
                            setFormOpen(true);
                          }}
                          onCancelCharge={(chargeId) => {
                            setCancelFor({
                              patientId: patient.id,
                              chargeId,
                            });
                            setCancelOpen(true);
                          }}
                          onDeleteCharge={(chargeId) =>
                            setDropFor({ patient, chargeId })
                          }
                          onLabels={() => {
                            setLabelFor(patient);
                            setLabelOpen(true);
                          }}
                          onReceipt={(payment) => {
                            setReceiptFor({ patient, payment });
                            setReceiptOpen(true);
                          }}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <PatientFormModal
        open={formOpen}
        patient={formFor}
        under={memberOf}
        onClose={() => setFormOpen(false)}
        onSubmit={submit}
      />

      <VisitModal
        open={visitOpen}
        patient={visitPatient}
        canCollect={canCollect}
        canSeeLabPrice={canSeeLabPrice}
        onClose={() => setVisitOpen(false)}
        onSubmit={submitVisit}
      />

      <ReceiptModal
        open={receiptOpen}
        patient={receiptPatient}
        payment={receiptFor?.payment ?? null}
        allPatients={patients}
        config={receiptConfig}
        onClose={() => setReceiptOpen(false)}
      />

      <CancelChargeModal
        open={cancelOpen}
        patient={cancelPatient}
        charge={cancelCharge_}
        onClose={() => {
          setCancelOpen(false);
          setCancelFor(null);
        }}
        onConfirm={(draft) => {
          if (!cancelFor || !user) return;
          const result = cancelCharge(cancelFor.patientId, cancelFor.chargeId, {
            ...draft,
            by: {
              name: user.name,
              nameAr: user.nameAr,
              role: user.role,
              pinRef: pinRef || "----",
            },
          });
          if (!result.ok) {
            showNotice(
              result.reason === "no-reason"
                ? t.cancelCharge.reasonRequired
                : result.reason === "over-cap"
                  ? t.cancelCharge.overCap
                  : t.common.notAllowed,
            );
            return;
          }
          showNotice(
            result.refund === null
              ? t.cancelCharge.doneNone
              : result.refund.mode === "refund"
                ? `${t.cancelCharge.doneRefund} — ${formatAmount(result.refund.amountIqd, "IQD")}`
                : `${t.cancelCharge.doneCredit} — ${formatAmount(result.refund.amountIqd, "IQD")}`,
          );
        }}
      />

      <ConfirmDialog
        open={Boolean(dropFor)}
        onClose={() => setDropFor(null)}
        onConfirm={() => {
          if (!dropFor) return;
          // The money and the paperwork leave together: the line itself, any
          // refund filed against it, whatever was paid to the performing lab
          // and any result on the board. Every other test is untouched.
          removeCharge(dropFor.patient.id, dropFor.chargeId, operator);
          dropSupplier(dropFor.chargeId);
          dropResult(dropFor.chargeId);
          showNotice(t.charge.deleted);
        }}
        title={t.charge.deleteTitle}
        body={t.charge.deleteBody}
        detail={dropDetail}
        confirmLabel={t.charge.deleteConfirm}
        cancelLabel={t.charge.keep}
      />

      <ConfirmDialog
        open={Boolean(deleteFor)}
        onClose={() => setDeleteFor(null)}
        onConfirm={() => {
          if (!deleteFor) return;
          if (openId === deleteFor.id) setOpenId(null);
          remove(deleteFor.id, operator);
          showNotice(t.patients.deleted);
        }}
        title={t.patients.deleteTitle}
        body={t.patients.deleteBody}
        detail={
          deleteFor
            ? `${deleteFor.id} · ${fullName(deleteFor, lang) || fullName(deleteFor, "en")}`
            : undefined
        }
        confirmLabel={t.patients.confirmDelete}
        cancelLabel={t.patients.cancel}
      />

      <LabelModal
        open={labelOpen}
        onClose={() => {
          setLabelOpen(false);
          setLabelFor(null);
        }}
        patient={labelFor}
        allPatients={patients}
      />

      {canArchive && (
        <TrashPanel
          open={trashOpen}
          onClose={() => setTrashOpen(false)}
          deleted={deleted}
          onRestore={(id) => {
            restore(id, operator);
            showNotice(t.archive.restored);
          }}
          onPurge={(id) => {
            // Destroying the file has to take its tails with it: results filed
            // against its tests and money owed to outside labs for them. Those
            // live in their own stores and would otherwise be left pointing at
            // a patient who no longer exists.
            const going = deleted.filter(
              (entry) => entry.id === id || entry.deletedWith === id,
            );
            going.forEach((entry) =>
              entry.charges.forEach((charge) => {
                dropResult(charge.id);
                dropSupplier(charge.id);
              }),
            );
            purge(id, operator);
            showNotice(t.archive.purged);
          }}
        />
      )}

      <Toast message={notice} />
    </section>
  );
}
