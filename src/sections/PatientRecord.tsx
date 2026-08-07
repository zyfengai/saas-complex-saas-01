import { motion } from "framer-motion";
import { useI18n } from "@/i18n";
import { IconPencil, IconTrash } from "@/icons";
import {
  ageFrom,
  balanceOf,
  chargesTotal,
  paidTotal,
  type BiName,
  type Patient,
} from "@/data/patients";

function Particular({
  label,
  primary,
  secondary,
  lang,
}: {
  label: string;
  primary: string;
  secondary?: string;
  lang?: "ar" | "en";
}) {
  return (
    <div className="border-line-soft border-b border-dotted py-3">
      <dt className="label-caps text-ink-soft">{label}</dt>
      <dd className="mt-1.5 text-[16px] leading-snug" lang={lang}>
        {primary || <span className="text-ink-faint">—</span>}
        {secondary && (
          <span className="text-ink-faint ms-2 text-[14px]">{secondary}</span>
        )}
      </dd>
    </div>
  );
}

function NameParticular({ label, name }: { label: string; name: BiName }) {
  const { lang } = useI18n();
  const primary = lang === "ar" ? name.ar : name.en;
  const secondary = lang === "ar" ? name.en : name.ar;
  return (
    <Particular
      label={label}
      primary={primary || secondary}
      secondary={primary && secondary ? secondary : undefined}
    />
  );
}

export function PatientRecord({
  patient,
  canManage,
  onEdit,
  onDelete,
}: {
  patient: Patient;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t, lang, money, num, date, time } = useI18n();

  const charges = chargesTotal(patient);
  const paid = paidTotal(patient);
  const balance = balanceOf(patient);
  const age = ageFrom(patient.dob);

  const methodLabel = {
    cash: t.payment.cash,
    card: t.payment.card,
    transfer: t.payment.transfer,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
      className="bg-paper-deep border-line-soft border-t px-5 py-6 sm:px-8 sm:py-8"
    >
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <h4 className="label-caps text-ink border-line mb-1 border-b pb-3">
            {t.patients.title}
          </h4>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            <NameParticular label={t.patients.givenName} name={patient.given} />
            <NameParticular label={t.patients.surname} name={patient.surname} />
            <NameParticular
              label={t.patients.motherName}
              name={patient.mother}
            />
            <NameParticular
              label={t.patients.spouseName}
              name={patient.spouse}
            />
            <Particular
              label={t.patients.dob}
              primary={patient.dob ? date(patient.dob) : ""}
              secondary={
                age !== null ? `${num(age)} ${t.patients.years}` : undefined
              }
            />
            <Particular
              label={t.patients.visitDate}
              primary={date(patient.visitDate)}
            />
            <Particular
              label={t.patients.referringDoctor}
              primary={patient.referringDoctor}
            />
            <Particular
              label={t.patients.registeredOn}
              primary={patient.createdAt ? time(patient.createdAt) : ""}
            />
          </dl>

          {canManage && (
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onEdit}
                className="border-line hover:border-ink hover:bg-paper flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
              >
                <IconPencil width={16} height={16} />
                {t.patients.edit}
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="border-line text-clay hover:border-clay hover:bg-clay-wash flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
              >
                <IconTrash width={16} height={16} />
                {t.patients.delete}
              </button>
            </div>
          )}
        </div>

        <div>
          <h4 className="label-caps text-ink border-line mb-1 border-b pb-3">
            {t.patients.charges}
          </h4>
          {patient.charges.length === 0 ? (
            <p className="text-ink-faint py-4 text-[14px]">
              {t.patients.noCharges}
            </p>
          ) : (
            <table className="w-full border-collapse">
              <tbody>
                {patient.charges.map((charge) => (
                  <tr
                    key={charge.id}
                    className="border-line-soft border-b border-dotted"
                  >
                    <td className="py-2.5 pe-4 text-[15px]">
                      {lang === "ar" ? charge.nameAr : charge.name}
                      {charge.qty > 1 && (
                        <span className="text-ink-faint tnum ms-2 text-[13px]">
                          ×{num(charge.qty)}
                        </span>
                      )}
                    </td>
                    <td className="tnum py-2.5 text-end text-[15px] whitespace-nowrap">
                      {money(charge.qty * charge.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h4 className="label-caps text-ink border-line mt-8 mb-1 border-b pb-3">
            {t.patients.paymentDetails}
          </h4>
          {patient.payments.length === 0 ? (
            <p className="text-ink-faint py-4 text-[14px]">
              {t.patients.noPayments}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[380px] border-collapse">
                <thead>
                  <tr className="border-line border-b">
                    <th
                      scope="col"
                      className="label-caps text-ink-soft pb-2.5 text-start font-normal"
                    >
                      {t.patients.receiptNo}
                    </th>
                    <th
                      scope="col"
                      className="label-caps text-ink-soft pb-2.5 text-start font-normal"
                    >
                      {t.patients.paidOn}
                    </th>
                    <th
                      scope="col"
                      className="label-caps text-ink-soft pb-2.5 text-start font-normal"
                    >
                      {t.patients.method}
                    </th>
                    <th
                      scope="col"
                      className="label-caps text-ink-soft pb-2.5 text-end font-normal"
                    >
                      {t.patients.amount}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {patient.payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="border-line-soft border-b border-dotted"
                    >
                      <td className="tnum py-2.5 pe-4 text-[15px] tracking-[0.06em] whitespace-nowrap">
                        {payment.receiptNo}
                      </td>
                      <td className="tnum text-ink-soft py-2.5 pe-4 text-[15px] whitespace-nowrap">
                        {date(payment.at)}
                      </td>
                      <td className="text-ink-soft py-2.5 pe-4 text-[15px]">
                        {methodLabel[payment.method]}
                      </td>
                      <td className="tnum py-2.5 text-end text-[15px] whitespace-nowrap">
                        {money(payment.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <dl className="mt-6">
            <div className="flex items-baseline justify-between py-1.5">
              <dt className="label-caps text-ink-soft">
                {t.patients.totalCharges}
              </dt>
              <dd className="tnum text-[16px]">{money(charges)}</dd>
            </div>
            <div className="border-line flex items-baseline justify-between border-b py-1.5 pb-4">
              <dt className="label-caps text-ink-soft">
                {t.patients.totalPaid}
              </dt>
              <dd className="tnum text-[16px]">{money(paid)}</dd>
            </div>
            <div className="flex items-baseline justify-between pt-5">
              <dt className="label-caps text-ink font-semibold">
                {t.patients.balance}
              </dt>
              <dd className="tnum font-display text-clay text-[28px] leading-none sm:text-[32px]">
                {money(balance)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </motion.div>
  );
}
