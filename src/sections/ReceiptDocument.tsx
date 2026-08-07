import { forwardRef } from "react";
import { formatAmount, formatFigure } from "@/lib/money";
import {
  activeCharges,
  ageFrom,
  balanceOf,
  chargesTotal,
  netCollected,
  type Patient,
  type PatientPayment,
} from "@/data/patients";
import {
  MARGIN_MM,
  type ReceiptConfig,
  type ReceiptLang,
} from "@/data/receiptConfig";

export type ReceiptData = {
  main: Patient;
  /** Relatives the desk chose to put on this slip. */
  members: Patient[];
  payment: PatientPayment;
};

const LABELS = {
  receipt: { en: "Receipt", ar: "إيصال" },
  receiptNo: { en: "Receipt no.", ar: "رقم الإيصال" },
  date: { en: "Date", ar: "التاريخ" },
  patientNo: { en: "Patient no.", ar: "رقم المريض" },
  patient: { en: "Patient", ar: "المريض" },
  dob: { en: "Date of birth", ar: "تاريخ الميلاد" },
  age: { en: "Age", ar: "العمر" },
  years: { en: "yrs", ar: "سنة" },
  mother: { en: "Mother's name", ar: "اسم الأم" },
  spouse: { en: "Spouse", ar: "الزوج / الزوجة" },
  doctor: { en: "Referring doctor", ar: "الطبيب المحوِّل" },
  visit: { en: "Visit date", ar: "تاريخ الزيارة" },
  test: { en: "Test", ar: "الفحص" },
  provider: { en: "Provider", ar: "الجهة المنفِّذة" },
  release: { en: "Expected release", ar: "الإصدار المتوقع" },
  amount: { en: "Amount", ar: "المبلغ" },
  subtotal: { en: "Subtotal", ar: "المجموع الفرعي" },
  family: { en: "Family member", ar: "أحد أفراد الأسرة" },
  totalCharges: { en: "Total tests", ar: "إجمالي الفحوصات" },
  paidNow: { en: "Received on this receipt", ar: "المستلم بهذا الإيصال" },
  method: { en: "Method", ar: "طريقة الدفع" },
  totalPaid: { en: "Total paid to date", ar: "إجمالي المدفوع حتى تاريخه" },
  balance: { en: "Remaining balance", ar: "الرصيد المتبقي" },
  cashier: { en: "Cashier", ar: "أمين الصندوق" },
  received: { en: "Received by", ar: "استلمها" },
  cash: { en: "Cash", ar: "نقدًا" },
  card: { en: "Card", ar: "بطاقة" },
  transfer: { en: "Transfer", ar: "حوالة" },
} as const;

type LabelKey = keyof typeof LABELS;

/** Renders a label in whichever script(s) the template is set to. */
function label(key: LabelKey, lang: ReceiptLang): string {
  const pair = LABELS[key];
  if (lang === "en") return pair.en;
  if (lang === "ar") return pair.ar;
  return `${pair.en} / ${pair.ar}`;
}

function bilingual(en: string, ar: string, lang: ReceiptLang): string {
  if (lang === "en") return en || ar;
  if (lang === "ar") return ar || en;
  if (!en) return ar;
  if (!ar) return en;
  return `${en} — ${ar}`;
}

function nameOf(patient: Patient, lang: ReceiptLang): string {
  const en = [patient.given.en, patient.surname.en].filter(Boolean).join(" ");
  const ar = [patient.given.ar, patient.surname.ar].filter(Boolean).join(" ");
  return bilingual(en, ar, lang);
}

function Field({ term, value }: { term: string; value: string }) {
  return (
    <div style={{ display: "flex", gap: "3mm", alignItems: "baseline" }}>
      <span
        style={{
          fontSize: "8.5px",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          opacity: 0.72,
          whiteSpace: "nowrap",
        }}
      >
        {term}
      </span>
      <span style={{ fontSize: "11px" }}>{value || "—"}</span>
    </div>
  );
}

function PersonLines({
  patient,
  config,
  lang,
  isMember,
  formatDate,
}: {
  patient: Patient;
  config: ReceiptConfig;
  lang: ReceiptLang;
  isMember: boolean;
  formatDate: (iso: string) => string;
}) {
  // Cancelled tests are filtered out here, so they can never reach a slip.
  const lines = activeCharges(patient);
  const subtotal = chargesTotal(patient);
  const columns =
    2 + (config.showProvider ? 1 : 0) + (config.showExpectedRelease ? 1 : 0);

  return (
    <div style={{ marginTop: isMember ? "5mm" : "3mm" }}>
      {isMember && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            gap: "4mm",
            marginBottom: "1.5mm",
          }}
        >
          <span style={{ fontSize: "11.5px", fontWeight: 600 }}>
            {nameOf(patient, lang)}
          </span>
          <span
            style={{
              fontSize: "9px",
              letterSpacing: "0.1em",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {label("family", lang)} · {patient.id}
          </span>
        </div>
      )}

      <table className="receipt-table">
        <thead>
          <tr>
            <th style={{ textAlign: "start" }}>{label("test", lang)}</th>
            {config.showProvider && (
              <th style={{ textAlign: "start" }}>{label("provider", lang)}</th>
            )}
            {config.showExpectedRelease && (
              <th style={{ textAlign: "start" }}>{label("release", lang)}</th>
            )}
            <th style={{ textAlign: "end" }}>{label("amount", lang)}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((charge) => (
            <tr key={charge.id}>
              <td style={{ paddingInlineEnd: "4mm" }}>
                {bilingual(charge.name, charge.nameAr, lang)}
              </td>
              {config.showProvider && (
                <td style={{ paddingInlineEnd: "4mm", opacity: 0.78 }}>
                  {bilingual(charge.provider, charge.providerAr, lang)}
                </td>
              )}
              {config.showExpectedRelease && (
                <td
                  style={{
                    paddingInlineEnd: "4mm",
                    opacity: 0.78,
                    fontVariantNumeric: "tabular-nums",
                    whiteSpace: "nowrap",
                  }}
                >
                  {charge.expectedRelease
                    ? formatDate(charge.expectedRelease)
                    : "—"}
                </td>
              )}
              <td
                style={{
                  textAlign: "end",
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {formatAmount(charge.price, charge.currency)}
              </td>
            </tr>
          ))}
          {lines.length === 0 && (
            <tr>
              <td colSpan={columns} style={{ opacity: 0.7 }}>
                —
              </td>
            </tr>
          )}
          <tr>
            <td
              colSpan={columns - 1}
              style={{
                fontSize: "8.5px",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                borderBottom: "none",
              }}
            >
              {label("subtotal", lang)}
            </td>
            <td
              style={{
                textAlign: "end",
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
                borderBottom: "none",
              }}
            >
              {formatAmount(subtotal, "IQD")}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * A receipt laid out at true A4. `fit` is applied by whoever renders it after
 * measuring the content, so a long visit shrinks rather than spilling onto a
 * second sheet.
 */
export const ReceiptDocument = forwardRef<
  HTMLDivElement,
  {
    data: ReceiptData;
    config: ReceiptConfig;
    fit?: number;
    bodyRef?: React.Ref<HTMLDivElement>;
    formatDate: (iso: string) => string;
  }
>(function ReceiptDocument(
  { data, config, fit = 1, bodyRef, formatDate },
  ref,
) {
  const { main, members, payment } = data;
  const lang = config.language;
  const dir = lang === "ar" ? "rtl" : "ltr";

  const people = [main, ...members];
  const grandCharges = people.reduce(
    (sum, patient) => sum + chargesTotal(patient),
    0,
  );
  // Net of anything handed back, so the three figures on the slip reconcile
  // after a cancellation: charges less held equals the balance shown.
  const grandPaid = people.reduce(
    (sum, patient) => sum + netCollected(patient),
    0,
  );
  const grandBalance = people.reduce(
    (sum, patient) => sum + balanceOf(patient),
    0,
  );
  const age = ageFrom(main.dob);

  return (
    <div
      ref={ref}
      dir={dir}
      lang={lang === "ar" ? "ar" : "en"}
      className={`receipt-page${config.monochrome ? "" : " receipt-tinted"}`}
      style={
        {
          "--receipt-fit": fit,
          "--receipt-pad": `${MARGIN_MM[config.margin]}mm`,
        } as React.CSSProperties
      }
    >
      <div className="receipt-fit" ref={bodyRef}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "8mm",
          }}
        >
          <div>
            <p style={{ margin: 0, fontSize: "17px", lineHeight: 1.2 }}>
              {bilingual(config.labName, config.labNameAr, lang)}
            </p>
            <p style={{ margin: "1.5mm 0 0", fontSize: "10px", opacity: 0.78 }}>
              {bilingual(config.addressLine, config.addressLineAr, lang)}
            </p>
            <p
              style={{
                margin: "0.5mm 0 0",
                fontSize: "10px",
                opacity: 0.78,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {config.phone}
              {config.licence ? ` · ${config.licence}` : ""}
            </p>
          </div>

          <div style={{ textAlign: "end", flexShrink: 0 }}>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
              }}
            >
              {label("receipt", lang)}
            </p>
            <p
              style={{
                margin: "2mm 0 0",
                fontSize: "13px",
                fontVariantNumeric: "tabular-nums",
                letterSpacing: "0.08em",
              }}
            >
              {payment.receiptNo}
            </p>
            <p
              style={{
                margin: "0.5mm 0 0",
                fontSize: "10px",
                opacity: 0.78,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {label("date", lang)}: {formatDate(payment.date)}
            </p>
          </div>
        </header>

        <hr className="receipt-rule" style={{ margin: "4mm 0" }} />

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "1.5mm 8mm",
          }}
        >
          <Field term={label("patient", lang)} value={nameOf(main, lang)} />
          <Field term={label("patientNo", lang)} value={main.id} />
          {config.showParticulars && (
            <>
              <Field
                term={label("dob", lang)}
                value={
                  main.dob
                    ? `${formatDate(main.dob)}${
                        age !== null ? `  (${age} ${label("years", lang)})` : ""
                      }`
                    : ""
                }
              />
              <Field
                term={label("mother", lang)}
                value={bilingual(main.mother.en, main.mother.ar, lang)}
              />
              <Field
                term={label("spouse", lang)}
                value={bilingual(main.spouse.en, main.spouse.ar, lang)}
              />
            </>
          )}
          <Field
            term={label("visit", lang)}
            value={formatDate(main.visitDate)}
          />
          {config.showDoctor && (
            <Field term={label("doctor", lang)} value={main.referringDoctor} />
          )}
        </section>

        <hr className="receipt-rule" style={{ margin: "4mm 0 0" }} />

        <div style={{ flex: "1 1 auto" }}>
          <PersonLines
            patient={main}
            config={config}
            lang={lang}
            isMember={false}
            formatDate={formatDate}
          />
          {members.map((member) => (
            <PersonLines
              key={member.id}
              patient={member}
              config={config}
              lang={lang}
              isMember
              formatDate={formatDate}
            />
          ))}
        </div>

        <section style={{ marginTop: "5mm" }}>
          <hr className="receipt-rule" />
          <dl
            style={{
              margin: "3mm 0 0",
              display: "grid",
              gridTemplateColumns: "1fr auto",
              rowGap: "1.6mm",
              columnGap: "8mm",
            }}
          >
            <dt style={{ fontSize: "10.5px" }}>
              {label("totalCharges", lang)}
            </dt>
            <dd
              style={{
                margin: 0,
                textAlign: "end",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatAmount(grandCharges, "IQD")}
            </dd>

            <dt style={{ fontSize: "10.5px" }}>
              {label("paidNow", lang)} · {label("method", lang)}:{" "}
              {label(payment.method, lang)}
            </dt>
            <dd
              style={{
                margin: 0,
                textAlign: "end",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatAmount(payment.amount, payment.currency)}
              {payment.currency !== "IQD" &&
                ` (${formatAmount(payment.amountIqd, "IQD")})`}
            </dd>

            <dt style={{ fontSize: "10.5px" }}>{label("totalPaid", lang)}</dt>
            <dd
              style={{
                margin: 0,
                textAlign: "end",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatAmount(grandPaid, "IQD")}
            </dd>
          </dl>

          {config.showBalance && (
            <>
              <hr className="receipt-rule" style={{ margin: "3mm 0" }} />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "8mm",
                }}
              >
                <span
                  style={{
                    fontSize: "10px",
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                  }}
                >
                  {label("balance", lang)}
                </span>
                <span
                  style={{
                    fontSize: "20px",
                    fontVariantNumeric: "tabular-nums",
                    whiteSpace: "nowrap",
                  }}
                >
                  {formatFigure(grandBalance, "IQD")}
                  <span
                    style={{
                      fontSize: "11px",
                      letterSpacing: "0.1em",
                      marginInlineStart: "2mm",
                    }}
                  >
                    IQD
                  </span>
                </span>
              </div>
            </>
          )}
        </section>

        <footer style={{ marginTop: "6mm" }}>
          {(config.footerNote || config.footerNoteAr) && (
            <p style={{ margin: 0, fontSize: "9.5px", opacity: 0.8 }}>
              {bilingual(config.footerNote, config.footerNoteAr, lang)}
            </p>
          )}
          {config.showSignature && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "14mm",
                marginTop: "9mm",
              }}
            >
              {(["cashier", "received"] as const).map((key) => (
                <div key={key} style={{ flex: 1 }}>
                  <hr className="receipt-hair" />
                  <p
                    style={{
                      margin: "1.5mm 0 0",
                      fontSize: "8.5px",
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      opacity: 0.72,
                    }}
                  >
                    {label(key, lang)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
});
