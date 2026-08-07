import { motion } from "framer-motion";
import { useAuth } from "@/auth/AuthContext";
import { useI18n } from "@/i18n";
import { IconReceipt } from "@/icons";
import type { LabOrder } from "@/data/order";

export function PatientHeader({
  order,
  onCollectPayment,
  balance,
}: {
  order: LabOrder;
  onCollectPayment: () => void;
  balance: number;
}) {
  const { t, lang, num } = useI18n();
  const { can } = useAuth();
  const allowed = can("payments.collect");

  const meta = [
    {
      label: t.patient.ageSex,
      value: `${num(order.age)} ${t.patient.years} / ${order.sex === "male" ? t.patient.male : t.patient.female}`,
    },
    {
      label: t.patient.referringDoctor,
      value: lang === "ar" ? order.referringDoctorAr : order.referringDoctor,
    },
    { label: t.patient.fileNumber, value: order.fileNumber },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
      className="border-line border-b py-8 md:py-10"
      aria-labelledby="patient-name"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h1
            id="patient-name"
            className="font-display text-[34px] leading-[1.08] tracking-[-0.015em] sm:text-[44px] md:text-[54px]"
          >
            {lang === "ar" ? order.patientNameAr : order.patientName}
          </h1>
          <p className="label-caps text-ink-soft mt-3">
            {t.patient.patientId}{" "}
            <span className="text-ink tnum ms-1 tracking-[0.14em]">
              {order.patientId}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onCollectPayment}
          disabled={!allowed || balance <= 0}
          title={!allowed ? t.common.notAllowed : undefined}
          className={[
            "group flex shrink-0 items-center justify-center gap-3 border px-6 py-4 transition-all duration-200",
            allowed && balance > 0
              ? "border-ink/25 hover:border-ink hover:bg-ink hover:text-paper"
              : "border-line text-ink-faint cursor-not-allowed",
          ].join(" ")}
        >
          <IconReceipt width={19} height={19} />
          <span className="text-[16px] whitespace-nowrap">
            {t.patient.collectPayment}
          </span>
        </button>
      </div>

      <dl className="mt-9 flex flex-col gap-5 sm:flex-row sm:gap-0">
        {meta.map((item, index) => (
          <div
            key={item.label}
            className={[
              "sm:flex-1",
              index > 0 ? "sm:border-line sm:border-s sm:ps-7" : "",
              index < meta.length - 1 ? "sm:pe-7" : "",
            ].join(" ")}
          >
            <dt className="label-caps text-ink-soft">{item.label}</dt>
            <dd className="mt-1.5 text-[17px]">{item.value}</dd>
          </div>
        ))}
      </dl>
    </motion.section>
  );
}
