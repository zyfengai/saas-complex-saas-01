import { motion } from "framer-motion";
import { useI18n } from "@/i18n";
import {
  IconClose,
  IconPencil,
  IconPlus,
  IconPrinter,
  IconReceipt,
  IconTrash,
} from "@/icons";
import { formatAmount, formatFigure } from "@/lib/money";
import {
  ageFrom,
  balanceOf,
  chargesTotal,
  creditTotal,
  fullName,
  paidTotal,
  refundedTotal,
  refundsForCharge,
  type BiName,
  type Patient,
  type PatientPayment,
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
  members,
  head,
  canManage,
  canBook,
  canSeeLabPrice,
  onEdit,
  onDelete,
  onAddVisit,
  onAddMember,
  onCancelCharge,
  onDeleteCharge,
  onLabels,
  onReceipt,
}: {
  patient: Patient;
  members: Patient[];
  head: Patient | null;
  canManage: boolean;
  canBook: boolean;
  /** Inter-lab prices reach the desk that settles with the performing labs. */
  canSeeLabPrice: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddVisit: () => void;
  onAddMember: () => void;
  onCancelCharge: (chargeId: string) => void;
  onDeleteCharge: (chargeId: string) => void;
  /** Opens the label run for this patient and, optionally, their household. */
  onLabels: () => void;
  onReceipt: (payment: PatientPayment) => void;
}) {
  const { t, lang, num, date, time } = useI18n();

  const charges = chargesTotal(patient);
  const paid = paidTotal(patient);
  const refunded = refundedTotal(patient);
  const credit = creditTotal(patient);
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
            <Particular label={t.patients.phone} primary={patient.phone} />
            <Particular label={t.patients.email} primary={patient.email} />
          </dl>

          <h4 className="label-caps text-ink border-line mt-8 mb-1 flex items-baseline justify-between border-b pb-3">
            <span>{t.family.title}</span>
            {head ? (
              <span className="text-ink-faint normal-case">
                {t.family.memberOf} {fullName(head, lang)}
              </span>
            ) : (
              members.length > 0 && (
                <span className="tnum text-ink-faint">
                  {num(members.length + 1)} {t.family.count}
                </span>
              )
            )}
          </h4>

          {members.length === 0 ? (
            <p className="text-ink-faint py-3 text-[14px]">{t.family.none}</p>
          ) : (
            <ul className="divide-line-soft divide-y divide-dotted">
              {members.map((member) => {
                const memberBalance = balanceOf(member);
                return (
                  <li
                    key={member.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5"
                  >
                    <span className="text-[15px]">
                      {fullName(member, lang)}
                      <span className="tnum text-ink-faint ms-2 text-[12.5px] tracking-[0.1em]">
                        {member.id}
                      </span>
                    </span>
                    <span className="tnum text-clay text-[14px] whitespace-nowrap">
                      {formatFigure(memberBalance, "IQD")}
                      <span className="ms-1.5 text-[11px] tracking-[0.1em]">
                        IQD
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {canManage && (
            <div className="mt-6 flex flex-wrap gap-3">
              {canBook && (
                <button
                  type="button"
                  onClick={onAddVisit}
                  className="bg-ink text-paper hover:bg-clay flex items-center gap-2 px-4 py-2.5 text-[14px] transition-colors duration-200"
                >
                  <IconPlus width={16} height={16} />
                  {t.patients.addTests}
                </button>
              )}
              <button
                type="button"
                onClick={onAddMember}
                className="border-line hover:border-ink hover:bg-paper flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
              >
                <IconPlus width={16} height={16} />
                {t.family.add}
              </button>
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
                onClick={onLabels}
                className="border-line hover:border-ink hover:bg-paper flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
              >
                <IconPrinter width={16} height={16} />
                {t.labels.print}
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse">
                <thead>
                  <tr className="border-line border-b">
                    <th
                      scope="col"
                      className="label-caps text-ink-soft pb-2.5 text-start font-normal"
                    >
                      {t.visit.test}
                    </th>
                    <th
                      scope="col"
                      className="label-caps text-ink-soft pb-2.5 text-start font-normal"
                    >
                      {t.patients.expectedRelease}
                    </th>
                    {canSeeLabPrice && (
                      <th
                        scope="col"
                        className="label-caps text-ink-soft pb-2.5 text-end font-normal"
                      >
                        {t.visit.labApplied}
                      </th>
                    )}
                    <th
                      scope="col"
                      className="label-caps text-ink-soft pb-2.5 text-end font-normal"
                    >
                      {t.patients.price}
                    </th>
                    {canBook && (
                      <th
                        scope="col"
                        className={canManage ? "w-16 pb-2.5" : "w-8 pb-2.5"}
                      />
                    )}
                  </tr>
                </thead>
                <tbody>
                  {patient.charges.map((charge) => {
                    const dead = charge.status === "cancelled";
                    const backs = refundsForCharge(patient, charge.id);
                    return (
                      <tr
                        key={charge.id}
                        className="border-line-soft border-b border-dotted"
                      >
                        <td className="py-2.5 pe-4 text-[15px]">
                          <span className={dead ? "line-through" : undefined}>
                            {lang === "ar" ? charge.nameAr : charge.name}
                          </span>
                          {dead && (
                            <span className="label-caps text-clay border-clay-soft ms-2 border px-1.5 py-0.5 align-middle text-[10px]">
                              {t.charge.cancelled}
                            </span>
                          )}
                          <span className="text-ink-faint block text-[12.5px]">
                            {lang === "ar"
                              ? charge.providerAr
                              : charge.provider}
                            {" · "}
                            {charge.kind === "in_house"
                              ? t.visit.kindInHouse
                              : t.visit.kindReferral}
                            {charge.duo && ` · ${t.settlements.duoZero}`}
                          </span>
                          {dead && (
                            <span className="border-clay-soft text-ink-soft mt-1.5 block border-s-2 ps-2.5 text-[12.5px]">
                              <span className="block">
                                {t.patients.cancelReason}:{" "}
                                {charge.cancelReason || "—"}
                              </span>
                              <span className="text-ink-faint block">
                                {charge.cancelledOn
                                  ? date(charge.cancelledOn)
                                  : ""}
                                {charge.cancelledBy &&
                                  ` · ${t.patients.cancelledBy} ${
                                    lang === "ar"
                                      ? charge.cancelledByAr ||
                                        charge.cancelledBy
                                      : charge.cancelledBy
                                  }`}
                                {charge.cancelledPinRef &&
                                  ` · PIN ••••·${charge.cancelledPinRef}`}
                              </span>
                              {backs.length === 0 ? (
                                <span className="text-ink-faint block">
                                  {t.patients.cancelNoRefund}
                                </span>
                              ) : (
                                backs.map((back) => (
                                  <span
                                    key={back.id}
                                    className={[
                                      "block tabular-nums",
                                      back.mode === "refund"
                                        ? "text-clay"
                                        : "text-moss",
                                    ].join(" ")}
                                  >
                                    {back.mode === "refund"
                                      ? t.patients.refundedOn
                                      : t.patients.creditedOn}
                                    : {formatAmount(back.amountIqd, "IQD")}
                                  </span>
                                ))
                              )}
                            </span>
                          )}
                        </td>
                        <td className="tnum text-ink-soft py-2.5 pe-4 text-[14px] whitespace-nowrap">
                          {dead ? (
                            <span className="text-ink-faint">—</span>
                          ) : charge.expectedRelease ? (
                            date(charge.expectedRelease)
                          ) : (
                            <span className="text-ink-faint">
                              {t.patients.pending}
                            </span>
                          )}
                        </td>
                        {canSeeLabPrice && (
                          <td
                            className={[
                              "tnum text-ink-soft py-2.5 pe-4 text-end text-[14px] whitespace-nowrap",
                              dead ? "text-ink-faint line-through" : "",
                            ].join(" ")}
                          >
                            {charge.duo ? (
                              <span className="text-ink-faint">—</span>
                            ) : (
                              formatAmount(charge.labCost, charge.labCurrency)
                            )}
                          </td>
                        )}
                        <td
                          className={[
                            "tnum py-2.5 text-end text-[15px] whitespace-nowrap",
                            dead ? "text-ink-faint line-through" : "",
                          ].join(" ")}
                        >
                          {formatAmount(charge.price, charge.currency)}
                          {charge.currency !== "IQD" && (
                            <span className="text-ink-faint block text-[12.5px]">
                              ≈ {formatAmount(charge.amountIqd, "IQD")}
                            </span>
                          )}
                        </td>
                        {canBook && (
                          <td className="py-2.5 ps-2 align-middle">
                            <div className="flex items-center justify-end gap-0.5">
                              {!dead && (
                                <button
                                  type="button"
                                  onClick={() => onCancelCharge(charge.id)}
                                  title={t.charge.cancel}
                                  aria-label={`${t.charge.cancel} — ${
                                    lang === "ar" ? charge.nameAr : charge.name
                                  }`}
                                  className="text-ink-faint hover:text-clay hover:bg-clay-wash rounded-none p-1 transition-colors duration-150"
                                >
                                  <IconClose width={15} height={15} />
                                </button>
                              )}
                              {canManage && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteCharge(charge.id)}
                                  title={t.charge.delete}
                                  aria-label={`${t.charge.delete} — ${
                                    lang === "ar" ? charge.nameAr : charge.name
                                  }`}
                                  className="text-ink-faint hover:text-clay hover:bg-clay-wash rounded-none p-1 transition-colors duration-150"
                                >
                                  <IconTrash width={15} height={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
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
                    <th scope="col" className="w-8 pb-2.5" />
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
                        {date(payment.date)}
                      </td>
                      <td className="text-ink-soft py-2.5 pe-4 text-[15px]">
                        {methodLabel[payment.method]}
                      </td>
                      <td className="tnum py-2.5 text-end text-[15px] whitespace-nowrap">
                        {formatAmount(payment.amount, payment.currency)}
                        {payment.currency !== "IQD" && (
                          <span className="text-ink-faint block text-[12.5px]">
                            ≈ {formatAmount(payment.amountIqd, "IQD")}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 ps-2 text-end align-middle">
                        <button
                          type="button"
                          onClick={() => onReceipt(payment)}
                          title={t.receiptDoc.title}
                          aria-label={`${t.receiptDoc.title} ${payment.receiptNo}`}
                          className="text-ink-faint hover:text-ink hover:bg-paper rounded-none p-1 transition-colors duration-150"
                        >
                          <IconReceipt width={16} height={16} />
                        </button>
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
              <dd className="tnum text-[16px]">
                {formatAmount(charges, "IQD")}
              </dd>
            </div>
            <div
              className={[
                "flex items-baseline justify-between py-1.5",
                refunded === 0 && credit === 0
                  ? "border-line border-b pb-4"
                  : "",
              ].join(" ")}
            >
              <dt className="label-caps text-ink-soft">
                {t.patients.totalPaid}
              </dt>
              <dd className="tnum text-[16px]">{formatAmount(paid, "IQD")}</dd>
            </div>
            {refunded > 0 && (
              <div
                className={[
                  "flex items-baseline justify-between py-1.5",
                  credit === 0 ? "border-line border-b pb-4" : "",
                ].join(" ")}
              >
                <dt className="label-caps text-ink-soft">
                  {t.patients.totalRefunded}
                </dt>
                <dd className="tnum text-clay text-[16px]">
                  −{formatAmount(refunded, "IQD")}
                </dd>
              </div>
            )}
            {credit > 0 && (
              <div className="border-line flex items-baseline justify-between border-b py-1.5 pb-4">
                <dt className="label-caps text-ink-soft">
                  {t.patients.creditHeld}
                  <span className="text-ink-faint block normal-case">
                    {t.patients.creditNote}
                  </span>
                </dt>
                <dd className="tnum text-moss text-[16px]">
                  {formatAmount(credit, "IQD")}
                </dd>
              </div>
            )}
            <div className="flex items-baseline justify-between pt-5">
              <dt className="label-caps text-ink font-semibold">
                {balance < 0 ? t.cancelCharge.afterCredit : t.patients.balance}
              </dt>
              <dd
                className={[
                  "tnum font-display text-[28px] leading-none sm:text-[32px]",
                  // Red is reserved for money the patient owes; an overpaid
                  // record is credit in their favour and must not read as debt.
                  balance < 0 ? "text-moss" : "text-clay",
                ].join(" ")}
              >
                {formatFigure(Math.abs(balance), "IQD")}
                <span className="ms-2 text-[15px] tracking-[0.1em]">IQD</span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </motion.div>
  );
}
