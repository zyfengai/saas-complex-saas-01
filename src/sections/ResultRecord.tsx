import { motion } from "framer-motion";
import { useI18n } from "@/i18n";
import {
  IconCheck,
  IconClock,
  IconDownload,
  IconEye,
  IconPencil,
  IconReceipt,
  IconWhatsApp,
} from "@/icons";
import { StatusBadge } from "@/components/StatusBadge";
import { downloadFile, formatBytes, openFile } from "@/lib/fileStore";
import { formatFigure } from "@/lib/money";
import { balanceOf, type Patient, type PatientCharge } from "@/data/patients";
import {
  canNotify,
  statusOf,
  type AuditEntry,
  type LabResult,
} from "@/data/results";

function ActionLabel({ entry }: { entry: AuditEntry }) {
  const { t } = useI18n();
  const label = t.results.actions[entry.action];
  return (
    <span className="text-[14.5px]">
      {label}
      {entry.detail && (
        <span className="text-ink-faint ms-1.5 text-[13px]">
          {entry.detail}
        </span>
      )}
    </span>
  );
}

export function ResultRecord({
  patient,
  charge,
  result,
  canEnter,
  canReview,
  canDeliver,
  onEdit,
  onApprove,
  onDeliver,
  onNotify,
}: {
  patient: Patient;
  charge: PatientCharge;
  result: LabResult | null;
  canEnter: boolean;
  canReview: boolean;
  canDeliver: boolean;
  onEdit: () => void;
  onApprove: () => void;
  onDeliver: () => void;
  onNotify: () => void;
}) {
  const { t, lang, date, time, num } = useI18n();

  const status = statusOf(result);
  const balance = balanceOf(patient);
  const notifiable = canNotify(status, balance);
  const history = result ? [...result.history].reverse() : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="border-line-soft bg-paper-deep/55 grid gap-8 border-t px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
    >
      <div className="min-w-0">
        <h4 className="label-caps text-ink border-line border-b pb-3">
          {t.results.values}
        </h4>

        {result && result.values.length > 0 ? (
          <table className="mt-1 w-full border-collapse">
            <thead>
              <tr className="border-line border-b">
                <th
                  scope="col"
                  className="label-caps text-ink-soft pb-2.5 text-start font-normal"
                >
                  {t.results.analyte}
                </th>
                <th
                  scope="col"
                  className="label-caps text-ink-soft pb-2.5 text-end font-normal"
                >
                  {t.results.value}
                </th>
                <th
                  scope="col"
                  className="label-caps text-ink-soft hidden pb-2.5 text-start font-normal sm:table-cell"
                >
                  {t.results.reference}
                </th>
              </tr>
            </thead>
            <tbody>
              {result.values.map((row) => (
                <tr
                  key={row.id}
                  className="border-line-soft border-b border-dotted"
                >
                  <td className="py-2.5 pe-4 text-[15px]">
                    {lang === "ar" && row.analyteAr
                      ? row.analyteAr
                      : row.analyte}
                    {row.analyteAr && row.analyte && (
                      <span className="text-ink-faint block text-[12.5px]">
                        {lang === "ar" ? row.analyte : row.analyteAr}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pe-4 text-end whitespace-nowrap">
                    <span
                      className={[
                        "tnum text-[15px]",
                        row.flag === "high" || row.flag === "low"
                          ? "text-clay"
                          : "",
                      ].join(" ")}
                    >
                      {row.value}
                    </span>
                    {row.unit && (
                      <span className="text-ink-faint ms-1.5 text-[12.5px]">
                        {row.unit}
                      </span>
                    )}
                    {row.flag !== "normal" && (
                      <span className="label-caps text-clay ms-1.5 text-[10px]">
                        {t.results.flags[row.flag]}
                      </span>
                    )}
                  </td>
                  <td className="tnum text-ink-soft hidden py-2.5 text-[14px] sm:table-cell">
                    {row.reference}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-ink-faint py-4 text-[14.5px]">
            {t.results.noValues}
          </p>
        )}

        {result?.note && (
          <p className="border-line bg-paper mt-4 rounded-[3px] border px-4 py-3 text-[14.5px] leading-relaxed">
            {result.note}
          </p>
        )}

        <h4 className="label-caps text-ink border-line mt-8 border-b pb-3">
          {t.results.files}
        </h4>
        {result && result.files.length > 0 ? (
          <ul>
            {result.files.map((file) => (
              <li
                key={file.id}
                className="border-line-soft flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-dotted py-2.5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[14.5px]">
                    {file.name}
                  </span>
                  <span className="tnum text-ink-faint text-[12.5px]">
                    {formatBytes(file.size)} · {time(file.at)}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void openFile(file.id)}
                    className="border-line hover:border-ink hover:bg-paper flex items-center gap-1.5 border px-3 py-1.5 text-[13px] transition-colors"
                  >
                    <IconEye width={15} height={15} />
                    {t.results.view}
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadFile(file.id, file.name)}
                    className="border-line hover:border-ink hover:bg-paper flex items-center gap-1.5 border px-3 py-1.5 text-[13px] transition-colors"
                  >
                    <IconDownload width={15} height={15} />
                    {t.results.download}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-faint py-4 text-[14.5px]">
            {t.results.noFiles}
          </p>
        )}
      </div>

      <div className="min-w-0">
        <h4 className="label-caps text-ink border-line border-b pb-3">
          {t.results.progress}
        </h4>

        <dl className="mt-3">
          <div className="border-line-soft flex items-baseline justify-between gap-4 border-b border-dotted py-2">
            <dt className="label-caps text-ink-soft">{t.results.stage}</dt>
            <dd>
              <StatusBadge status={status} />
            </dd>
          </div>
          <div className="border-line-soft flex items-baseline justify-between gap-4 border-b border-dotted py-2">
            <dt className="label-caps text-ink-soft">{t.patients.visitDate}</dt>
            <dd className="tnum text-[15px]">{date(charge.addedOn)}</dd>
          </div>
          <div className="border-line-soft flex items-baseline justify-between gap-4 border-b border-dotted py-2">
            <dt className="label-caps text-ink-soft">
              {t.patients.expectedRelease}
            </dt>
            <dd className="tnum text-[15px]">
              {charge.expectedRelease ? (
                date(charge.expectedRelease)
              ) : (
                <span className="text-ink-faint">{t.patients.pending}</span>
              )}
            </dd>
          </div>
          {result?.approvedAt && (
            <div className="border-line-soft flex items-baseline justify-between gap-4 border-b border-dotted py-2">
              <dt className="label-caps text-ink-soft">
                {t.results.approvedOn}
              </dt>
              <dd className="tnum text-[15px]">{time(result.approvedAt)}</dd>
            </div>
          )}
          {result?.deliveredAt && (
            <div className="border-line-soft flex items-baseline justify-between gap-4 border-b border-dotted py-2">
              <dt className="label-caps text-ink-soft">
                {t.results.deliveredOn}
              </dt>
              <dd className="tnum text-[15px]">{time(result.deliveredAt)}</dd>
            </div>
          )}
          <div className="border-line-soft flex items-baseline justify-between gap-4 border-b border-dotted py-2">
            <dt className="label-caps text-ink-soft">{t.patients.balance}</dt>
            <dd className="tnum text-clay text-[16px]">
              {formatFigure(balance, "IQD")}
              <span className="ms-1.5 text-[11px] tracking-[0.1em]">IQD</span>
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap gap-2.5">
          {canEnter && (
            <button
              type="button"
              onClick={onEdit}
              className="bg-ink text-paper hover:bg-clay flex items-center gap-2 px-4 py-2.5 text-[14px] transition-colors duration-200"
            >
              <IconPencil width={16} height={16} />
              {status === "pending" ? t.results.enter : t.results.editValues}
            </button>
          )}
          {canReview && (status === "in_progress" || status === "pending") && (
            <button
              type="button"
              onClick={onApprove}
              className="border-moss text-moss hover:bg-moss-wash flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
            >
              <IconCheck width={16} height={16} />
              {t.results.approve}
            </button>
          )}
          {canDeliver && status === "completed" && (
            <button
              type="button"
              onClick={onDeliver}
              className="border-amber text-amber hover:bg-amber-wash flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
            >
              <IconReceipt width={16} height={16} />
              {t.results.deliver}
            </button>
          )}
          {status === "delivered" && (
            <button
              type="button"
              onClick={onNotify}
              className={[
                "flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200",
                notifiable
                  ? "border-moss text-moss hover:bg-moss-wash"
                  : "border-clay text-clay hover:bg-clay-wash",
              ].join(" ")}
            >
              <IconWhatsApp width={16} height={16} />
              {notifiable ? t.results.notify : t.results.notifyBlocked}
            </button>
          )}
        </div>

        {status === "delivered" && !notifiable && (
          <p className="text-clay mt-3 text-[13px] leading-relaxed">
            {t.notify.blocked}
          </p>
        )}
        {status === "completed" && (
          <p className="text-ink-faint mt-3 text-[13px] leading-relaxed">
            {t.results.awaitingDelivery}
          </p>
        )}
        {status === "in_progress" && (
          <p className="text-ink-faint mt-3 text-[13px] leading-relaxed">
            {t.results.awaitingReview}
          </p>
        )}

        <h4 className="label-caps text-ink border-line mt-8 flex items-center gap-2 border-b pb-3">
          <IconClock width={15} height={15} className="text-ink-soft" />
          {t.results.history}
          {history.length > 0 && (
            <span className="tnum text-ink-faint">({num(history.length)})</span>
          )}
        </h4>

        {history.length === 0 ? (
          <p className="text-ink-faint py-4 text-[14.5px]">
            {t.results.noHistory}
          </p>
        ) : (
          <ol className="mt-1">
            {history.map((entry) => (
              <li
                key={entry.id}
                className="border-line-soft border-b border-dotted py-2.5"
              >
                <ActionLabel entry={entry} />
                <p className="text-ink-faint mt-0.5 text-[12.5px]">
                  <span>
                    {lang === "ar" ? entry.userNameAr : entry.userName}
                  </span>
                  <span className="tnum ms-2">PIN ••••·{entry.pinRef}</span>
                  <span className="tnum ms-2">{time(entry.at)}</span>
                </p>
              </li>
            ))}
          </ol>
        )}
        <p className="text-ink-faint mt-3 text-[12px] leading-relaxed">
          {t.results.pinNote}
        </p>
      </div>
    </motion.div>
  );
}
