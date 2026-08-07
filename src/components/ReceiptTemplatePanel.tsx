import { Field } from "@/components/Field";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import {
  type ReceiptConfig,
  type ReceiptLang,
  type ReceiptMargin,
} from "@/data/receiptConfig";

const LANGS: ReceiptLang[] = ["en", "ar", "both"];
const MARGINS: ReceiptMargin[] = ["narrow", "normal", "wide"];

function Choice<T extends string>({
  legend,
  options,
  value,
  labels,
  onChange,
}: {
  legend: string;
  options: T[];
  value: T;
  labels: Record<string, string>;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset>
      <legend className="label-caps text-ink-soft">{legend}</legend>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={value === option}
            className={[
              "border px-2 py-2 text-[13px] transition-colors duration-150",
              value === option
                ? "border-ink bg-ink text-paper"
                : "border-line hover:border-ink/45",
            ].join(" ")}
          >
            {labels[option]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="border-line-soft flex cursor-pointer items-center justify-between gap-4 border-b border-dotted py-2.5">
      <span className="text-[14.5px]">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-clay h-4 w-4 shrink-0"
      />
    </label>
  );
}

export function ReceiptTemplatePanel({
  open,
  onClose,
  config,
  patch,
  reset,
}: {
  open: boolean;
  onClose: () => void;
  config: ReceiptConfig;
  patch: (next: Partial<ReceiptConfig>) => void;
  reset: () => void;
}) {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="lg"
      title={t.receiptTpl.title}
      subtitle={t.receiptTpl.subtitle}
    >
      <h3 className="label-caps text-ink border-line border-b pb-3">
        {t.receiptTpl.header}
      </h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          label={`${t.receiptTpl.labName} — EN`}
          dir="ltr"
          value={config.labName}
          onChange={(labName) => patch({ labName })}
        />
        <Field
          label={`${t.receiptTpl.labName} — AR`}
          dir="rtl"
          lang="ar"
          value={config.labNameAr}
          onChange={(labNameAr) => patch({ labNameAr })}
        />
        <Field
          label={`${t.receiptTpl.address} — EN`}
          dir="ltr"
          value={config.addressLine}
          onChange={(addressLine) => patch({ addressLine })}
        />
        <Field
          label={`${t.receiptTpl.address} — AR`}
          dir="rtl"
          lang="ar"
          value={config.addressLineAr}
          onChange={(addressLineAr) => patch({ addressLineAr })}
        />
        <Field
          label={t.receiptTpl.phone}
          dir="ltr"
          value={config.phone}
          onChange={(phone) => patch({ phone })}
        />
        <Field
          label={t.receiptTpl.licence}
          dir="ltr"
          value={config.licence}
          onChange={(licence) => patch({ licence })}
        />
      </div>

      <h3 className="label-caps text-ink border-line mt-8 border-b pb-3">
        {t.receiptTpl.layout}
      </h3>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <Choice
          legend={t.receiptTpl.language}
          options={LANGS}
          value={config.language}
          labels={{
            en: t.receiptDoc.en,
            ar: t.receiptDoc.ar,
            both: t.receiptDoc.both,
          }}
          onChange={(language) => patch({ language })}
        />
        <Choice
          legend={t.receiptTpl.margin}
          options={MARGINS}
          value={config.margin}
          labels={{
            narrow: t.receiptTpl.narrow,
            normal: t.receiptTpl.normal,
            wide: t.receiptTpl.wide,
          }}
          onChange={(margin) => patch({ margin })}
        />
      </div>

      <div className="mt-5">
        <Toggle
          label={t.receiptTpl.monochrome}
          checked={config.monochrome}
          onChange={(monochrome) => patch({ monochrome })}
        />
        <Toggle
          label={t.receiptTpl.showParticulars}
          checked={config.showParticulars}
          onChange={(showParticulars) => patch({ showParticulars })}
        />
        <Toggle
          label={t.receiptTpl.showDoctor}
          checked={config.showDoctor}
          onChange={(showDoctor) => patch({ showDoctor })}
        />
        <Toggle
          label={t.receiptTpl.showProvider}
          checked={config.showProvider}
          onChange={(showProvider) => patch({ showProvider })}
        />
        <Toggle
          label={t.receiptTpl.showExpectedRelease}
          checked={config.showExpectedRelease}
          onChange={(showExpectedRelease) => patch({ showExpectedRelease })}
        />
        <Toggle
          label={t.receiptTpl.showBalance}
          checked={config.showBalance}
          onChange={(showBalance) => patch({ showBalance })}
        />
        <Toggle
          label={t.receiptTpl.showSignature}
          checked={config.showSignature}
          onChange={(showSignature) => patch({ showSignature })}
        />
      </div>

      <h3 className="label-caps text-ink border-line mt-8 border-b pb-3">
        {t.receiptTpl.footer}
      </h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          label="EN"
          dir="ltr"
          value={config.footerNote}
          onChange={(footerNote) => patch({ footerNote })}
        />
        <Field
          label="AR"
          dir="rtl"
          lang="ar"
          value={config.footerNoteAr}
          onChange={(footerNoteAr) => patch({ footerNoteAr })}
        />
      </div>

      <p className="text-ink-faint mt-5 text-[12.5px]">
        {t.receiptTpl.savedNote}
      </p>

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.receiptTpl.done}
        </button>
        <button
          type="button"
          onClick={reset}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.receiptTpl.reset}
        </button>
      </div>
    </Modal>
  );
}
