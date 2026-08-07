import { useEffect, useMemo, useState } from "react";
import { Field } from "@/components/Field";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import { IconTranslate } from "@/icons";
import { transliterateArabic } from "@/lib/transliterate";
import {
  EMPTY_DRAFT,
  toDateKey,
  type BiName,
  type Patient,
  type PatientDraft,
} from "@/data/patients";

type NameKey = "given" | "surname" | "mother" | "spouse";

const NAME_KEYS: NameKey[] = ["given", "surname", "mother", "spouse"];

/**
 * A Latin spelling counts as hand-written only when it differs from what the
 * engine would produce, so fixing an Arabic typo still refreshes an
 * auto-filled name while leaving a corrected spelling untouched.
 */
function looksHandWritten(name: BiName): boolean {
  return Boolean(name.en) && name.en !== transliterateArabic(name.ar);
}

export function PatientFormModal({
  open,
  onClose,
  onSubmit,
  patient,
  under,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (draft: PatientDraft) => void;
  patient?: Patient | null;
  /** Set when registering a relative under an existing patient. */
  under?: Patient | null;
}) {
  const { t } = useI18n();
  const editing = Boolean(patient);
  const asMember = !editing && Boolean(under);

  const [draft, setDraft] = useState<PatientDraft>(EMPTY_DRAFT);
  // Once the front desk edits a Latin field by hand, transliteration stops
  // overwriting it.
  const [manual, setManual] = useState<Record<NameKey, boolean>>({
    given: false,
    surname: false,
    mother: false,
    spouse: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (patient) {
      setDraft({
        given: patient.given,
        surname: patient.surname,
        mother: patient.mother,
        spouse: patient.spouse,
        dob: patient.dob,
        visitDate: patient.visitDate,
        referringDoctor: patient.referringDoctor,
        phone: patient.phone,
        email: patient.email,
        householdOf: patient.householdOf,
      });
      setManual({
        given: looksHandWritten(patient.given),
        surname: looksHandWritten(patient.surname),
        mother: looksHandWritten(patient.mother),
        spouse: looksHandWritten(patient.spouse),
      });
    } else if (under) {
      // A relative arrives with the family already known, so the surname,
      // visit and referrer come across and only the first name is new.
      setDraft({
        ...EMPTY_DRAFT,
        surname: under.surname,
        visitDate: under.visitDate || toDateKey(new Date()),
        referringDoctor: under.referringDoctor,
        phone: under.phone,
        householdOf: under.id,
      });
      setManual({
        given: false,
        surname: looksHandWritten(under.surname),
        mother: false,
        spouse: false,
      });
    } else {
      setDraft({ ...EMPTY_DRAFT, visitDate: toDateKey(new Date()) });
      setManual({
        given: false,
        surname: false,
        mother: false,
        spouse: false,
      });
    }
    setErrors({});
  }, [open, patient, under]);

  const labels: Record<NameKey, string> = useMemo(
    () => ({
      given: t.patients.givenName,
      surname: t.patients.surname,
      mother: t.patients.motherName,
      spouse: t.patients.spouseName,
    }),
    [t],
  );

  const setName = (key: NameKey, next: BiName) => {
    setDraft((prev) => ({ ...prev, [key]: next }));
  };

  const onArabicChange = (key: NameKey, value: string) => {
    const latin = manual[key] ? draft[key].en : transliterateArabic(value);
    setName(key, { ar: value, en: latin });
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const onLatinChange = (key: NameKey, value: string) => {
    setManual((prev) => ({ ...prev, [key]: true }));
    setName(key, { ar: draft[key].ar, en: value });
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const submit = () => {
    const next: Record<string, string> = {};
    if (!draft.given.ar.trim() && !draft.given.en.trim())
      next.given = t.patients.requiredGiven;
    if (!draft.surname.ar.trim() && !draft.surname.en.trim())
      next.surname = t.patients.requiredSurname;
    if (!draft.visitDate) next.visitDate = t.patients.requiredVisit;

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    onSubmit(draft);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="lg"
      title={
        editing
          ? t.patients.editTitle
          : asMember
            ? t.family.add
            : t.patients.register
      }
      subtitle={
        editing
          ? t.patients.editSubtitle
          : asMember
            ? t.family.addSubtitle
            : t.patients.registerSubtitle
      }
    >
      {editing && patient && (
        <p className="label-caps text-ink-soft border-line bg-paper-deep mb-6 rounded-[3px] border px-4 py-3">
          {t.patients.number}
          <span className="tnum text-ink ms-2 tracking-[0.14em]">
            {patient.id}
          </span>
        </p>
      )}

      {asMember && under && (
        <p className="label-caps text-ink-soft border-line bg-paper-deep mb-6 rounded-[3px] border px-4 py-3">
          {t.family.memberOf}
          <span className="text-ink ms-2">
            {[under.given.en, under.surname.en].filter(Boolean).join(" ")}
          </span>
          <span className="tnum text-ink-faint ms-2 tracking-[0.14em]">
            {under.id}
          </span>
        </p>
      )}

      <div className="hidden gap-4 sm:grid sm:grid-cols-2">
        <p className="label-caps text-ink flex items-center gap-2">
          {t.patients.nameArabic}
        </p>
        <p className="label-caps text-ink flex items-center gap-2">
          <IconTranslate width={14} height={14} className="text-ink-faint" />
          {t.patients.nameEnglish}
        </p>
      </div>

      <div className="border-line divide-line mt-3 divide-y border-y">
        {NAME_KEYS.map((key) => (
          <div key={key} className="grid gap-4 py-4 sm:grid-cols-2">
            <Field
              label={labels[key]}
              dir="rtl"
              lang="ar"
              value={draft[key].ar}
              error={errors[key]}
              onChange={(value) => onArabicChange(key, value)}
            />
            <Field
              label={labels[key]}
              dir="ltr"
              lang="en"
              value={draft[key].en}
              hint={
                !manual[key] && draft[key].en
                  ? t.patients.autoTranslated
                  : undefined
              }
              onChange={(value) => onLatinChange(key, value)}
            />
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Field
          label={t.patients.dob}
          type="date"
          dir="ltr"
          value={draft.dob}
          onChange={(value) => setDraft((prev) => ({ ...prev, dob: value }))}
        />
        <Field
          label={t.patients.visitDate}
          type="date"
          dir="ltr"
          value={draft.visitDate}
          error={errors.visitDate}
          onChange={(value) => {
            setDraft((prev) => ({ ...prev, visitDate: value }));
            setErrors((prev) => ({ ...prev, visitDate: "" }));
          }}
        />
        <Field
          label={t.patients.referringDoctor}
          value={draft.referringDoctor}
          onChange={(value) =>
            setDraft((prev) => ({ ...prev, referringDoctor: value }))
          }
        />
        <Field
          label={t.patients.phone}
          dir="ltr"
          value={draft.phone}
          onChange={(value) => setDraft((prev) => ({ ...prev, phone: value }))}
        />
        <Field
          label={t.patients.email}
          dir="ltr"
          value={draft.email}
          onChange={(value) => setDraft((prev) => ({ ...prev, email: value }))}
        />
      </div>

      <p className="text-ink-faint mt-3 text-[13px]">
        {t.patients.contactHint}
      </p>

      {!editing && (
        <p className="text-ink-faint mt-5 text-[13px]">
          {t.patients.autoNumber}
        </p>
      )}

      <div className="mt-7 flex gap-3">
        <button
          type="button"
          onClick={submit}
          className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {editing ? t.patients.saveChanges : t.patients.save}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.patients.cancel}
        </button>
      </div>
    </Modal>
  );
}
