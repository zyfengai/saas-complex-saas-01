import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PatientFormModal } from "@/components/PatientFormModal";
import { Toast } from "@/components/Toast";
import { VisitModal } from "@/components/VisitModal";
import { useI18n } from "@/i18n";
import { IconChevronDown, IconPlus, IconSearch } from "@/icons";
import { formatFigure } from "@/lib/money";
import { PatientRecord } from "@/sections/PatientRecord";
import {
  balanceOf,
  fullName,
  searchPatients,
  usePatients,
  type Patient,
  type PatientDraft,
  type VisitDraft,
} from "@/data/patients";

const ROW_GRID =
  "grid-cols-2 gap-x-5 gap-y-1 sm:grid-cols-[10.5rem_minmax(0,1fr)_8rem_8rem_1.5rem] sm:items-baseline sm:gap-6";

export function Patients() {
  const { t, lang, date, num } = useI18n();
  const { can } = useAuth();
  const { patients, create, update, remove, addVisit } = usePatients();

  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [formFor, setFormFor] = useState<Patient | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [visitFor, setVisitFor] = useState<Patient | null>(null);
  const [visitOpen, setVisitOpen] = useState(false);
  const [deleteFor, setDeleteFor] = useState<Patient | null>(null);
  const [notice, setNotice] = useState("");

  const canManage = can("patients.manage");
  const canBook = can("orders.create");
  const canCollect = can("payments.collect");
  const results = useMemo(
    () => searchPatients(patients, query),
    [patients, query],
  );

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
    ? (results.find((entry) => entry.id === visitFor.id) ??
      patients.find((entry) => entry.id === visitFor.id) ??
      null)
    : null;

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
            {num(results.length)} {t.patients.resultCount}
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setFormFor(null);
              setFormOpen(true);
            }}
            className="bg-ink text-paper hover:bg-clay flex items-center gap-2.5 px-5 py-3.5 text-[15px] transition-colors duration-200"
          >
            <IconPlus width={16} height={16} />
            {t.patients.register}
          </button>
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

        {results.length === 0 ? (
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
            {results.map((patient) => {
              const expanded = openId === patient.id;
              const primary = fullName(patient, lang);
              const secondary = fullName(patient, lang === "ar" ? "en" : "ar");

              return (
                <li
                  key={patient.id}
                  className="border-line-soft border-b last:border-b-0"
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenId(expanded ? null : patient.id)}
                    className={[
                      "grid w-full rounded-none px-5 py-4 text-start transition-colors duration-150 sm:px-8",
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
                          canManage={canManage}
                          canBook={canBook}
                          onEdit={() => {
                            setFormFor(patient);
                            setFormOpen(true);
                          }}
                          onDelete={() => setDeleteFor(patient)}
                          onAddVisit={() => {
                            setVisitFor(patient);
                            setVisitOpen(true);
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
        onClose={() => setFormOpen(false)}
        onSubmit={submit}
      />

      <VisitModal
        open={visitOpen}
        patient={visitPatient}
        canCollect={canCollect}
        onClose={() => setVisitOpen(false)}
        onSubmit={submitVisit}
      />

      <ConfirmDialog
        open={Boolean(deleteFor)}
        onClose={() => setDeleteFor(null)}
        onConfirm={() => {
          if (!deleteFor) return;
          if (openId === deleteFor.id) setOpenId(null);
          remove(deleteFor.id);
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

      <Toast message={notice} />
    </section>
  );
}
