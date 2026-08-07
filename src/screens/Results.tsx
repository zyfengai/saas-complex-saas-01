import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { NotifyModal } from "@/components/NotifyModal";
import {
  ResultEditorModal,
  type EditorSave,
} from "@/components/ResultEditorModal";
import { StatusBadge } from "@/components/StatusBadge";
import { TemplateManagerModal } from "@/components/TemplateManagerModal";
import { Toast } from "@/components/Toast";
import { useI18n } from "@/i18n";
import { IconChevronDown, IconFlask, IconSearch } from "@/icons";
import { deleteFile } from "@/lib/fileStore";
import { formatFigure } from "@/lib/money";
import { ResultRecord } from "@/sections/ResultRecord";
import {
  balanceOf,
  fullName,
  sortByVisitDate,
  type Patient,
  type PatientCharge,
} from "@/data/patients";
import { usePatients } from "@/data/patients";
import {
  RESULT_STATUSES,
  actorFrom,
  statusOf,
  useResults,
  type ResultContext,
  type ResultStatus,
} from "@/data/results";

const ROW_GRID =
  "grid-cols-2 gap-x-5 gap-y-1 sm:grid-cols-[10.5rem_minmax(0,1.15fr)_minmax(0,1fr)_7.5rem_8rem_1.5rem] sm:items-baseline sm:gap-5";

type Row = { patient: Patient; charge: PatientCharge };

type Filter = ResultStatus | "all";

const FILTERS: Filter[] = ["all", ...RESULT_STATUSES];

export function Results() {
  const { t, lang, date, num } = useI18n();
  const { can, user, pinRef } = useAuth();
  const { patients } = usePatients();
  const {
    results,
    resultFor,
    saveEntry,
    attachFile,
    removeFile,
    approve,
    deliver,
    recordNotice,
    prime,
  } = useResults();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [editFor, setEditFor] = useState<Row | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [approveFor, setApproveFor] = useState<Row | null>(null);
  const [deliverFor, setDeliverFor] = useState<Row | null>(null);
  const [notifyFor, setNotifyFor] = useState<Row | null>(null);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const canView = can("results.view");
  const canEnter = can("results.enter");
  const canUpload = can("results.upload");
  const canReview = can("results.review");
  const canDeliver = can("patients.manage");

  // Give the board something to stand on the first time it is opened.
  useEffect(() => {
    if (canView && patients.length > 0) prime(patients);
  }, [canView, patients, prime]);

  // One line per active test on a visit; cancelled tests never carry a result.
  const rows = useMemo<Row[]>(() => {
    const all: Row[] = sortByVisitDate(patients).flatMap((patient) =>
      patient.charges
        .filter((charge) => charge.status === "active")
        .map((charge) => ({ patient, charge })),
    );

    const needle = query.trim().toLowerCase();
    return all.filter(({ patient, charge }) => {
      if (filter !== "all" && statusOf(resultFor(charge.id)) !== filter)
        return false;
      if (!needle) return true;
      const haystack = [
        patient.id,
        fullName(patient, "en"),
        fullName(patient, "ar"),
        charge.code,
        charge.name,
        charge.nameAr,
        charge.provider,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [patients, query, filter, resultFor, results]);

  const counts = useMemo(() => {
    const tally: Record<ResultStatus, number> = {
      pending: 0,
      in_progress: 0,
      completed: 0,
      delivered: 0,
    };
    for (const patient of patients) {
      for (const charge of patient.charges) {
        if (charge.status !== "active") continue;
        tally[statusOf(resultFor(charge.id))] += 1;
      }
    }
    return tally;
  }, [patients, resultFor, results]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  if (!canView) {
    return (
      <section className="py-20">
        <p className="text-ink-soft text-[16px]">{t.common.notAllowed}</p>
      </section>
    );
  }

  const actor = actorFrom(user, pinRef);

  const applyEdit = async (row: Row, save: EditorSave) => {
    if (!actor) return;
    const ctx: ResultContext = { patient: row.patient, charge: row.charge };
    for (const file of save.added) attachFile(ctx, actor, file);
    for (const fileId of save.removed) {
      removeFile(ctx, actor, fileId);
      void deleteFile(fileId);
    }
    saveEntry(
      ctx,
      actor,
      {
        values: save.values,
        note: save.note,
        templateId: save.templateId,
      },
      `${save.values.length} ${t.results.valuesLogged}`,
    );
    showNotice(t.results.saved);
  };

  return (
    <section className="pt-8 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h2 className="text-[26px] leading-tight sm:text-[30px]">
            {t.results.title}
          </h2>
          <p className="text-ink-soft tnum mt-2 text-[14px]">
            {num(rows.length)} {t.results.resultCount}
          </p>
        </div>

        {(canUpload || canEnter) && (
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="border-line hover:border-ink hover:bg-paper-deep flex items-center gap-2 border px-4 py-3 text-[14.5px] transition-colors duration-200"
          >
            <IconFlask width={17} height={17} />
            {t.templates.title}
          </button>
        )}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <label className="border-line bg-paper focus-within:border-ink flex min-w-[16rem] flex-1 items-center gap-3 border px-4 transition-colors duration-150">
          <IconSearch width={17} height={17} className="text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.results.searchPlaceholder}
            autoComplete="off"
            className="h-12 w-full border-0 bg-transparent text-[15.5px] outline-none"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => setFilter(entry)}
              aria-pressed={filter === entry}
              className={[
                "label-caps border px-3 py-2.5 text-[11px] transition-colors duration-150",
                filter === entry
                  ? "border-ink bg-ink text-paper"
                  : "border-line hover:border-ink/45",
              ].join(" ")}
            >
              {entry === "all" ? t.results.all : t.results.status[entry]}
              {entry !== "all" && (
                <span className="tnum ms-1.5">{num(counts[entry])}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="border-line bg-paper mt-6 rounded-[4px] border">
        <div
          className={`label-caps text-ink-soft border-line hidden border-b px-5 py-3 sm:grid sm:px-8 ${ROW_GRID}`}
        >
          <span>{t.patients.number}</span>
          <span>{t.results.patient}</span>
          <span>{t.results.test}</span>
          <span>{t.patients.visitDate}</span>
          <span className="text-end">{t.results.stage}</span>
          <span />
        </div>

        {rows.length === 0 ? (
          <div className="px-5 py-16 text-center sm:px-8">
            <p className="text-[17px]">{t.results.empty}</p>
            <p className="text-ink-faint mt-2 text-[14px]">
              {t.results.emptyHint}
            </p>
          </div>
        ) : (
          <ul>
            {rows.map(({ patient, charge }) => {
              const expanded = openKey === charge.id;
              const result = resultFor(charge.id);
              const status = statusOf(result);
              const balance = balanceOf(patient);

              return (
                <li
                  key={charge.id}
                  className="border-line-soft border-b last:border-b-0"
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenKey(expanded ? null : charge.id)}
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
                    <span className="justify-self-end sm:order-5 sm:justify-self-auto sm:text-end">
                      <StatusBadge status={status} size="sm" />
                    </span>
                    <span className="min-w-0 truncate text-[16.5px] sm:order-2">
                      {fullName(patient, lang)}
                      {balance > 0 && (
                        <span className="tnum text-clay ms-2 text-[13px] whitespace-nowrap">
                          {formatFigure(balance, "IQD")}
                        </span>
                      )}
                    </span>
                    <span className="text-ink-soft min-w-0 truncate text-[15px] sm:order-3">
                      <span className="tnum text-ink-faint me-2 text-[12.5px] tracking-[0.08em]">
                        {charge.code}
                      </span>
                      {lang === "ar" ? charge.nameAr : charge.name}
                    </span>
                    <span className="tnum text-ink-soft text-[14px] whitespace-nowrap sm:order-4 sm:text-[15px]">
                      {date(charge.addedOn)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-ink-faint hidden justify-end sm:order-6 sm:flex"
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
                        <ResultRecord
                          patient={patient}
                          charge={charge}
                          result={result}
                          canEnter={canEnter || canUpload}
                          canReview={canReview}
                          canDeliver={canDeliver}
                          onEdit={() => {
                            setEditFor({ patient, charge });
                            setEditOpen(true);
                          }}
                          onApprove={() => setApproveFor({ patient, charge })}
                          onDeliver={() => setDeliverFor({ patient, charge })}
                          onNotify={() => {
                            setNotifyFor({ patient, charge });
                            setNotifyOpen(true);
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

      <ResultEditorModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        patient={editFor?.patient ?? null}
        charge={editFor?.charge ?? null}
        result={editFor ? resultFor(editFor.charge.id) : null}
        operatorId={user?.id ?? ""}
        onSave={(save) => {
          if (editFor) void applyEdit(editFor, save);
        }}
      />

      <TemplateManagerModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        operatorId={user?.id ?? ""}
        canEdit={canUpload}
      />

      <NotifyModal
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
        patient={notifyFor?.patient ?? null}
        result={notifyFor ? resultFor(notifyFor.charge.id) : null}
        onSent={(channel, to) => {
          if (!notifyFor || !actor) return;
          recordNotice(
            { patient: notifyFor.patient, charge: notifyFor.charge },
            actor,
            channel,
            to,
          );
          showNotice(t.results.noticeLogged);
        }}
      />

      <ConfirmDialog
        open={Boolean(approveFor)}
        onClose={() => setApproveFor(null)}
        onConfirm={() => {
          if (!approveFor || !actor) return;
          approve(
            { patient: approveFor.patient, charge: approveFor.charge },
            actor,
          );
          showNotice(t.results.approved);
        }}
        title={t.results.approveTitle}
        body={t.results.approveBody}
        detail={
          approveFor
            ? `${approveFor.charge.code} · ${fullName(approveFor.patient, lang)}`
            : ""
        }
        confirmLabel={t.results.approve}
        cancelLabel={t.common.cancel}
        tone="affirm"
      />

      <ConfirmDialog
        open={Boolean(deliverFor)}
        onClose={() => setDeliverFor(null)}
        onConfirm={() => {
          if (!deliverFor || !actor) return;
          deliver(
            { patient: deliverFor.patient, charge: deliverFor.charge },
            actor,
          );
          showNotice(t.results.delivered);
        }}
        title={t.results.deliverTitle}
        body={t.results.deliverBody}
        detail={
          deliverFor
            ? `${deliverFor.charge.code} · ${fullName(deliverFor.patient, lang)}`
            : ""
        }
        confirmLabel={t.results.deliver}
        cancelLabel={t.common.cancel}
        tone="notice"
      />

      <Toast message={notice} />
    </section>
  );
}
