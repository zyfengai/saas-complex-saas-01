import { useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import { IconClose, IconPlus, IconTrash, IconUpload } from "@/icons";
import {
  ACCEPT_ATTRIBUTE,
  MAX_FILE_BYTES,
  formatBytes,
  kindOf,
  putFile,
  type StoredKind,
} from "@/lib/fileStore";
import { useTemplates } from "@/data/templates";
import {
  newValueRow,
  type LabResult,
  type ResultFile,
  type ResultFlag,
  type ResultValue,
} from "@/data/results";
import type { Patient, PatientCharge } from "@/data/patients";
import { fullName } from "@/data/patients";

const CELL =
  "bg-paper h-10 w-full border border-line px-2.5 text-[14px] focus:border-ink transition-colors duration-150";

const FLAGS: ResultFlag[] = ["normal", "high", "low"];

export type EditorSave = {
  values: ResultValue[];
  note: string;
  templateId: string | null;
  added: ResultFile[];
  removed: string[];
};

export function ResultEditorModal({
  open,
  onClose,
  patient,
  charge,
  result,
  operatorId,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  charge: PatientCharge | null;
  result: LabResult | null;
  operatorId: string;
  onSave: (save: EditorSave) => void;
}) {
  const { t, lang } = useI18n();
  const { templates } = useTemplates();
  const fileInput = useRef<HTMLInputElement | null>(null);

  const [values, setValues] = useState<ResultValue[]>([]);
  const [note, setNote] = useState("");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [staged, setStaged] = useState<{ file: File; kind: StoredKind }[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(result?.values.length ? result.values : [newValueRow()]);
    setNote(result?.note ?? "");
    setTemplateId(result?.templateId ?? null);
    setStaged([]);
    setRemoved([]);
    setError("");
    setBusy(false);
  }, [open, result]);

  const keptFiles = useMemo(
    () => (result?.files ?? []).filter((file) => !removed.includes(file.id)),
    [result, removed],
  );

  if (!patient || !charge) return null;

  const applyTemplate = (id: string) => {
    setTemplateId(id || null);
    const template = templates.find((entry) => entry.id === id);
    if (!template || template.rows.length === 0) return;
    // Anything already typed is kept; the template only lays out the rows that
    // are still missing.
    const typed = values.filter(
      (row) => row.analyte.trim() || row.value.trim(),
    );
    const fromTemplate: ResultValue[] = template.rows
      .filter(
        (row) =>
          !typed.some(
            (entry) =>
              entry.analyte.trim().toLowerCase() ===
              row.analyte.trim().toLowerCase(),
          ),
      )
      .map((row) => ({
        id: `v-${row.id}-${Math.random().toString(36).slice(2, 6)}`,
        analyte: row.analyte,
        analyteAr: row.analyteAr,
        value: "",
        unit: row.unit,
        reference: row.reference,
        flag: "normal" as ResultFlag,
      }));
    setValues([...typed, ...fromTemplate]);
  };

  const pickFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const next: { file: File; kind: StoredKind }[] = [];
    for (const file of Array.from(list)) {
      const kind = kindOf(file);
      if (!kind) {
        setError(t.results.fileKindError);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(t.results.fileSizeError);
        continue;
      }
      next.push({ file, kind });
    }
    if (next.length > 0) {
      setStaged((prev) => [...prev, ...next]);
      setError("");
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const save = async () => {
    const filled = values.filter(
      (row) => row.analyte.trim() || row.value.trim(),
    );
    if (filled.length === 0 && staged.length === 0 && keptFiles.length === 0) {
      setError(t.results.nothingToSave);
      return;
    }

    setBusy(true);
    try {
      const added: ResultFile[] = [];
      for (const item of staged) {
        const id = await putFile(item.file);
        added.push({
          id,
          name: item.file.name,
          size: item.file.size,
          kind: item.kind,
          at: new Date().toISOString(),
          by: operatorId,
        });
      }
      onSave({ values: filled, note, templateId, added, removed });
      onClose();
    } catch {
      setError(t.results.fileStoreError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="xl"
      title={t.results.editTitle}
      subtitle={`${lang === "ar" ? charge.nameAr : charge.name} · ${fullName(patient, lang)} · ${patient.id}`}
    >
      <div className="border-line bg-paper-deep grid gap-4 rounded-[3px] border px-4 py-3.5 sm:grid-cols-2">
        <div>
          <span className="label-caps text-ink-soft block">
            {t.results.template}
          </span>
          <select
            value={templateId ?? ""}
            onChange={(e) => applyTemplate(e.target.value)}
            className="border-line bg-paper focus:border-ink mt-2 h-11 w-full border px-2.5 text-[15px]"
          >
            <option value="">{t.results.noTemplate}</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {lang === "ar" ? template.nameAr : template.name}
              </option>
            ))}
          </select>
        </div>
        <p className="text-ink-faint self-end text-[13px]">
          {t.results.templateHint}
        </p>
      </div>

      <h3 className="label-caps text-ink border-line mt-7 flex items-baseline justify-between border-b pb-3">
        <span>{t.results.values}</span>
        <button
          type="button"
          onClick={() => setValues((prev) => [...prev, newValueRow()])}
          className="text-ink-soft hover:text-clay flex items-center gap-1.5 rounded-none text-[12px] normal-case transition-colors"
        >
          <IconPlus width={14} height={14} />
          {t.results.addRow}
        </button>
      </h3>

      <div className="mt-3 overflow-x-auto">
        <div className="min-w-[46rem]">
          <div className="label-caps text-ink-soft grid grid-cols-[minmax(0,1fr)_6rem_5.5rem_7.5rem_6.5rem_2rem] gap-2 pb-2">
            <span>{t.results.analyte}</span>
            <span>{t.results.value}</span>
            <span>{t.results.unit}</span>
            <span>{t.results.reference}</span>
            <span>{t.results.flag}</span>
            <span />
          </div>

          {values.map((row, index) => (
            <div
              key={row.id}
              className="border-line-soft grid grid-cols-[minmax(0,1fr)_6rem_5.5rem_7.5rem_6.5rem_2rem] items-start gap-2 border-b border-dotted py-2"
            >
              <div className="grid gap-1.5">
                <input
                  dir="ltr"
                  value={row.analyte}
                  placeholder={t.results.analyteEn}
                  onChange={(e) =>
                    setValues((prev) =>
                      prev.map((entry, i) =>
                        i === index
                          ? { ...entry, analyte: e.target.value }
                          : entry,
                      ),
                    )
                  }
                  className={CELL}
                />
                <input
                  dir="rtl"
                  lang="ar"
                  value={row.analyteAr}
                  placeholder={t.results.analyteAr}
                  onChange={(e) =>
                    setValues((prev) =>
                      prev.map((entry, i) =>
                        i === index
                          ? { ...entry, analyteAr: e.target.value }
                          : entry,
                      ),
                    )
                  }
                  className={CELL}
                />
              </div>
              <input
                dir="ltr"
                value={row.value}
                onChange={(e) =>
                  setValues((prev) =>
                    prev.map((entry, i) =>
                      i === index ? { ...entry, value: e.target.value } : entry,
                    ),
                  )
                }
                className={`${CELL} tnum`}
              />
              <input
                dir="ltr"
                value={row.unit}
                onChange={(e) =>
                  setValues((prev) =>
                    prev.map((entry, i) =>
                      i === index ? { ...entry, unit: e.target.value } : entry,
                    ),
                  )
                }
                className={CELL}
              />
              <input
                dir="ltr"
                value={row.reference}
                onChange={(e) =>
                  setValues((prev) =>
                    prev.map((entry, i) =>
                      i === index
                        ? { ...entry, reference: e.target.value }
                        : entry,
                    ),
                  )
                }
                className={`${CELL} tnum`}
              />
              <select
                value={row.flag}
                onChange={(e) =>
                  setValues((prev) =>
                    prev.map((entry, i) =>
                      i === index
                        ? { ...entry, flag: e.target.value as ResultFlag }
                        : entry,
                    ),
                  )
                }
                className={CELL}
              >
                {FLAGS.map((flag) => (
                  <option key={flag} value={flag}>
                    {t.results.flags[flag]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setValues((prev) => prev.filter((_, i) => i !== index))
                }
                aria-label={t.results.removeRow}
                className="text-ink-faint hover:text-clay mt-2 rounded-none p-1 transition-colors"
              >
                <IconClose width={15} height={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <h3 className="label-caps text-ink border-line mt-7 border-b pb-3">
        {t.results.files}
      </h3>

      <ul className="mt-1">
        {keptFiles.map((file) => (
          <li
            key={file.id}
            className="border-line-soft flex items-center justify-between gap-3 border-b border-dotted py-2.5"
          >
            <span className="min-w-0 truncate text-[14.5px]">{file.name}</span>
            <span className="flex items-center gap-3">
              <span className="tnum text-ink-faint text-[12.5px]">
                {formatBytes(file.size)}
              </span>
              <button
                type="button"
                onClick={() => setRemoved((prev) => [...prev, file.id])}
                aria-label={`${t.results.removeFile} ${file.name}`}
                className="text-ink-faint hover:text-clay rounded-none p-1 transition-colors"
              >
                <IconTrash width={15} height={15} />
              </button>
            </span>
          </li>
        ))}

        {staged.map((item, index) => (
          <li
            key={`${item.file.name}-${index}`}
            className="border-line-soft flex items-center justify-between gap-3 border-b border-dotted py-2.5"
          >
            <span className="min-w-0 truncate text-[14.5px]">
              {item.file.name}
              <span className="label-caps text-moss ms-2 text-[10px]">
                {t.results.newFile}
              </span>
            </span>
            <span className="flex items-center gap-3">
              <span className="tnum text-ink-faint text-[12.5px]">
                {formatBytes(item.file.size)}
              </span>
              <button
                type="button"
                onClick={() =>
                  setStaged((prev) => prev.filter((_, i) => i !== index))
                }
                aria-label={`${t.results.removeFile} ${item.file.name}`}
                className="text-ink-faint hover:text-clay rounded-none p-1 transition-colors"
              >
                <IconClose width={15} height={15} />
              </button>
            </span>
          </li>
        ))}
      </ul>

      <input
        ref={fileInput}
        type="file"
        multiple
        accept={ACCEPT_ATTRIBUTE}
        onChange={(e) => pickFiles(e.target.files)}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className="border-line hover:border-ink hover:bg-paper mt-4 flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
      >
        <IconUpload width={16} height={16} />
        {t.results.upload}
      </button>
      <p className="text-ink-faint mt-2 text-[12.5px]">{t.results.fileHint}</p>

      <div className="mt-7">
        <label htmlFor="result-note" className="label-caps text-ink-soft block">
          {t.results.note}
        </label>
        <textarea
          id="result-note"
          value={note}
          rows={3}
          onChange={(e) => setNote(e.target.value)}
          className="border-line bg-paper focus:border-ink mt-2 w-full border px-3 py-2.5 text-[15px] transition-colors duration-150"
        />
      </div>

      {error && (
        <p className="border-clay-soft bg-clay-wash text-clay mt-5 rounded-[3px] border px-4 py-3 text-[14px]">
          {error}
        </p>
      )}

      <p className="text-ink-faint mt-5 text-[12.5px]">{t.results.auditHint}</p>

      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200 disabled:opacity-60"
        >
          {busy ? t.results.saving : t.results.save}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.common.cancel}
        </button>
      </div>
    </Modal>
  );
}
