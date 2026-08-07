import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { Field } from "@/components/Field";
import { useI18n } from "@/i18n";
import { IconMail, IconWhatsApp } from "@/icons";
import { formatFigure } from "@/lib/money";
import { balanceOf, fullName, type Patient } from "@/data/patients";
import type { LabResult } from "@/data/results";

/** wa.me only accepts digits, so anything the desk typed for looks is dropped. */
function toWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("00") ? digits.slice(2) : digits;
}

export function NotifyModal({
  open,
  onClose,
  patient,
  result,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  result: LabResult | null;
  onSent: (channel: "whatsapp" | "email", to: string) => void;
}) {
  const { t, lang } = useI18n();
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!open || !patient) return;
    setPhone(patient.phone);
    setEmail(patient.email);
  }, [open, patient]);

  const balance = patient ? balanceOf(patient) : 0;

  const message = useMemo(() => {
    if (!patient || !result) return "";
    const name = fullName(patient, lang) || fullName(patient, "en");
    const test = lang === "ar" ? result.testNameAr : result.testName;
    return lang === "ar"
      ? `${name} المحترم/ة، نتيجة فحص ${test} (${patient.id}) جاهزة وتم تسليمها. شكراً لثقتكم بمختبر PMP.`
      : `Dear ${name}, your ${test} result (${patient.id}) is ready and has been released. Thank you for choosing PMP Laboratory.`;
  }, [patient, result, lang]);

  if (!patient || !result) return null;

  const blocked = balance > 0;

  const openWhatsApp = () => {
    const number = toWaNumber(phone);
    const url = number
      ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    onSent("whatsapp", phone.trim() || "—");
    onClose();
  };

  const openEmail = () => {
    const subject =
      lang === "ar"
        ? `نتيجة الفحص — ${patient.id}`
        : `Laboratory result — ${patient.id}`;
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(message)}`;
    onSent("email", email.trim() || "—");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="lg"
      title={t.notify.title}
      subtitle={`${lang === "ar" ? result.testNameAr : result.testName} · ${fullName(patient, lang)} · ${patient.id}`}
    >
      {blocked ? (
        <p className="border-clay-soft bg-clay-wash text-clay rounded-[3px] border px-4 py-3.5 text-[14.5px] leading-relaxed">
          {t.notify.blocked}
          <span className="tnum ms-1.5 font-medium">
            {formatFigure(balance, "IQD")} IQD
          </span>
        </p>
      ) : (
        <p className="border-line bg-paper-deep text-ink-soft rounded-[3px] border px-4 py-3.5 text-[14.5px] leading-relaxed">
          {t.notify.ready}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field
          label={t.patients.phone}
          dir="ltr"
          value={phone}
          onChange={setPhone}
          hint={t.notify.phoneHint}
        />
        <Field
          label={t.patients.email}
          dir="ltr"
          value={email}
          onChange={setEmail}
          hint={t.notify.emailHint}
        />
      </div>

      <h3 className="label-caps text-ink border-line mt-7 border-b pb-3">
        {t.notify.message}
      </h3>
      <p
        dir={lang === "ar" ? "rtl" : "ltr"}
        className="bg-paper-deep border-line mt-3 rounded-[3px] border px-4 py-3.5 text-[15px] leading-relaxed"
      >
        {message}
      </p>

      {result.notices.length > 0 && (
        <p className="text-ink-faint mt-4 text-[12.5px]">
          {t.notify.alreadySent}
        </p>
      )}

      <div className="mt-7 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={openWhatsApp}
          disabled={blocked}
          className="bg-moss text-paper hover:bg-ink flex flex-1 items-center justify-center gap-2 px-5 py-3.5 text-[15px] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <IconWhatsApp width={17} height={17} />
          {t.notify.whatsapp}
        </button>
        <button
          type="button"
          onClick={openEmail}
          disabled={blocked || !email.trim()}
          className="bg-ink text-paper hover:bg-clay flex flex-1 items-center justify-center gap-2 px-5 py-3.5 text-[15px] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <IconMail width={17} height={17} />
          {t.notify.email}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.receiptDoc.close}
        </button>
      </div>
    </Modal>
  );
}
