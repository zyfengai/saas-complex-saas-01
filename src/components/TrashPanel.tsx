import { useMemo, useState, useSyncExternalStore } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import { IconSearch } from "@/icons";
import { formatAmount } from "@/lib/money";
import {
  auditMatches,
  auditSnapshot,
  sortAudit,
  subscribeAudit,
  type AuditEntry,
} from "@/data/audit";
import {
  balanceOf,
  chargesTotal,
  fullName,
  type Patient,
} from "@/data/patients";

/**
 * The deleted file and the deletion log, both of them Admin Ibrahim's alone.
 * A record removed at the desk lands here rather than disappearing, and the
 * log beside it says who took it and when. Only from here can a file be put
 * back on the floor or destroyed for good.
 */
export function TrashPanel({
  open,
  onClose,
  deleted,
  onRestore,
  onPurge,
}: {
  open: boolean;
  onClose: () => void;
  deleted: Patient[];
  onRestore: (id: string) => void;
  onPurge: (id: string) => void;
}) {
  const { t, lang, date, time } = useI18n();
  const a = t.archive;

  const log = useSyncExternalStore(
    subscribeAudit,
    auditSnapshot,
    auditSnapshot,
  );
  const [tab, setTab] = useState<"files" | "log">("files");
  const [query, setQuery] = useState("");
  const [restoreFor, setRestoreFor] = useState<Patient | null>(null);
  const [purgeFor, setPurgeFor] = useState<Patient | null>(null);

  const files = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return deleted;
    return deleted.filter((patient) =>
      [
        patient.id,
        fullName(patient, "en"),
        fullName(patient, "ar"),
        patient.deletedBy,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [deleted, query]);

  const entries = useMemo(
    () => sortAudit(log).filter((entry) => auditMatches(entry, query)),
    [log, query],
  );

  function actionLabel(entry: AuditEntry): string {
    return a.actions[entry.action];
  }

  function subjectLabel(entry: AuditEntry): string {
    return a.subjects[entry.subject];
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        width="xl"
        title={a.title}
        subtitle={a.subtitle}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex">
            {(["files", "log"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setTab(code)}
                aria-pressed={tab === code}
                className={[
                  "-ms-px border px-4 py-2.5 text-[13px] transition-colors duration-200",
                  tab === code
                    ? "border-ink bg-ink text-paper"
                    : "border-line hover:border-ink",
                ].join(" ")}
              >
                {code === "files"
                  ? `${a.files} · ${deleted.length}`
                  : `${a.log} · ${log.length}`}
              </button>
            ))}
          </div>

          <div className="relative min-w-0 flex-1">
            <IconSearch className="text-ink-faint pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={a.search}
              className="border-line focus:border-ink bg-paper h-11 w-full border ps-10 pe-3 text-[15px]"
            />
          </div>
        </div>

        {tab === "files" ? (
          files.length === 0 ? (
            <p className="text-ink-faint mt-8 text-center text-[14px]">
              {deleted.length === 0 ? a.emptyFiles : a.noMatch}
            </p>
          ) : (
            <ul className="border-line mt-5 border-t">
              {files.map((patient) => (
                <li key={patient.id} className="border-line border-b py-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[16px]">{fullName(patient, lang)}</p>
                      <p className="text-ink-faint text-[12.5px] tabular-nums">
                        {patient.id} · {a.visit} {date(patient.visitDate)}
                      </p>
                      <p className="text-ink-soft mt-1.5 text-[13px]">
                        {a.deletedBy}{" "}
                        {lang === "ar"
                          ? patient.deletedByAr || patient.deletedBy
                          : patient.deletedBy}
                        {patient.deletedPinRef &&
                          ` · PIN ••••·${patient.deletedPinRef}`}
                      </p>
                      <p className="text-ink-faint text-[12.5px] tabular-nums">
                        {patient.deletedAt
                          ? `${date(patient.deletedAt)} · ${time(patient.deletedAt)}`
                          : ""}
                        {patient.deletedWith &&
                          ` · ${a.withHousehold} ${patient.deletedWith}`}
                      </p>
                      <p className="text-ink-soft mt-1.5 text-[13px] tabular-nums">
                        {patient.charges.length} {a.tests} ·{" "}
                        {formatAmount(chargesTotal(patient), "IQD")}
                        {balanceOf(patient) > 0 && (
                          <span className="text-clay">
                            {" "}
                            · {a.owing}{" "}
                            {formatAmount(balanceOf(patient), "IQD")}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => setRestoreFor(patient)}
                        className="border-line hover:border-ink border px-4 py-2.5 text-[14px] transition-colors duration-200"
                      >
                        {a.restore}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPurgeFor(patient)}
                        className="border-clay text-clay hover:bg-clay hover:text-paper border px-4 py-2.5 text-[14px] transition-colors duration-200"
                      >
                        {a.purge}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : entries.length === 0 ? (
          <p className="text-ink-faint mt-8 text-center text-[14px]">
            {log.length === 0 ? a.emptyLog : a.noMatch}
          </p>
        ) : (
          <div className="mt-5 max-h-[26rem] overflow-y-auto">
            <table className="w-full min-w-[34rem] border-collapse text-[14px]">
              <thead className="bg-paper sticky top-0">
                <tr className="border-line text-ink-soft label-caps border-b">
                  <th
                    scope="col"
                    className="py-2.5 pe-3 text-start font-normal"
                  >
                    {a.when}
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 pe-3 text-start font-normal"
                  >
                    {a.what}
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 pe-3 text-start font-normal"
                  >
                    {a.object}
                  </th>
                  <th scope="col" className="py-2.5 text-start font-normal">
                    {a.who}
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-line-soft border-b border-dotted last:border-b-0"
                  >
                    <td className="py-2.5 pe-3 align-top tabular-nums">
                      <span className="block">{date(entry.at)}</span>
                      <span className="text-ink-faint block text-[12px]">
                        {time(entry.at)}
                      </span>
                    </td>
                    <td className="py-2.5 pe-3 align-top">
                      <span
                        className={[
                          "label-caps border px-1.5 py-0.5 text-[10px]",
                          entry.action === "purge"
                            ? "border-clay-soft text-clay"
                            : entry.action === "restore"
                              ? "border-moss text-moss"
                              : "border-line text-ink-soft",
                        ].join(" ")}
                      >
                        {actionLabel(entry)}
                      </span>
                      <span className="text-ink-faint mt-1 block text-[12px]">
                        {subjectLabel(entry)}
                      </span>
                    </td>
                    <td className="py-2.5 pe-3 align-top">
                      <span className="block">
                        {lang === "ar" ? entry.labelAr : entry.label}
                      </span>
                      <span className="text-ink-faint block text-[12px] tabular-nums">
                        {entry.ref}
                        {entry.patientId &&
                          entry.patientId !== entry.ref &&
                          ` · ${entry.patientId}`}
                      </span>
                    </td>
                    <td className="py-2.5 align-top">
                      <span className="block">
                        {lang === "ar"
                          ? entry.byNameAr || entry.byName
                          : entry.byName}
                      </span>
                      <span className="text-ink-faint block text-[12px] tabular-nums">
                        PIN ••••·{entry.pinRef}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="border-line text-ink-faint mt-6 border-t pt-4 text-[12.5px] leading-relaxed">
          {a.footnote}
        </p>
      </Modal>

      <ConfirmDialog
        open={Boolean(restoreFor)}
        onClose={() => setRestoreFor(null)}
        onConfirm={() => {
          if (restoreFor) onRestore(restoreFor.id);
        }}
        tone="affirm"
        title={a.restoreTitle}
        body={a.restoreBody}
        detail={
          restoreFor
            ? `${fullName(restoreFor, lang)} · ${restoreFor.id}`
            : undefined
        }
        confirmLabel={a.restore}
        cancelLabel={t.common.cancel}
      />

      <ConfirmDialog
        open={Boolean(purgeFor)}
        onClose={() => setPurgeFor(null)}
        onConfirm={() => {
          if (purgeFor) onPurge(purgeFor.id);
        }}
        title={a.purgeTitle}
        body={a.purgeBody}
        detail={
          purgeFor ? `${fullName(purgeFor, lang)} · ${purgeFor.id}` : undefined
        }
        confirmLabel={a.purgeConfirm}
        cancelLabel={t.common.cancel}
      />
    </>
  );
}
