import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/Modal";
import { Field } from "@/components/Field";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useI18n } from "@/i18n";
import {
  IconClose,
  IconDownload,
  IconPlus,
  IconTrash,
  IconUpload,
} from "@/icons";
import {
  ACCEPT_ATTRIBUTE,
  MAX_FILE_BYTES,
  downloadFile,
  formatBytes,
  kindOf,
  putFile,
  type StoredKind,
} from "@/lib/fileStore";
import {
  emptyRow,
  newTemplateId,
  useTemplates,
  type ResultTemplate,
  type TemplateRow,
} from "@/data/templates";

const CELL =
  "bg-paper h-10 w-full border border-line px-2.5 text-[14px] focus:border-ink transition-colors duration-150";

export function TemplateManagerModal({
  open,
  onClose,
  operatorId,
  canEdit,
}: {
  open: boolean;
  onClose: () => void;
  operatorId: string;
  canEdit: boolean;
}) {
  const { t, lang, time, num } = useI18n();
  const { templates, add, remove } = useTemplates();
  const fileInput = useRef<HTMLInputElement | null>(null);

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [rows, setRows] = useState<TemplateRow[]>([emptyRow()]);
  const [file, setFile] = useState<{ file: File; kind: StoredKind } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleteFor, setDeleteFor] = useState<ResultTemplate | null>(null);

  useEffect(() => {
    if (open) return;
    setAdding(false);
    setError("");
  }, [open]);

  const resetForm = () => {
    setName("");
    setNameAr("");
    setRows([emptyRow()]);
    setFile(null);
    setError("");
  };

  const pickFile = (list: FileList | null) => {
    const picked = list?.[0];
    if (!picked) return;
    const kind = kindOf(picked);
    if (!kind) {
      setError(t.results.fileKindError);
    } else if (picked.size > MAX_FILE_BYTES) {
      setError(t.results.fileSizeError);
    } else {
      setFile({ file: picked, kind });
      setError("");
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const submit = async () => {
    if (!name.trim() && !nameAr.trim()) {
      setError(t.templates.nameRequired);
      return;
    }
    const filled = rows.filter(
      (row) => row.analyte.trim() || row.analyteAr.trim(),
    );
    if (!file && filled.length === 0) {
      setError(t.templates.emptyTemplate);
      return;
    }

    setBusy(true);
    try {
      const fileId = file ? await putFile(file.file) : null;
      add({
        id: newTemplateId(),
        name: name.trim() || nameAr.trim(),
        nameAr: nameAr.trim() || name.trim(),
        fileId,
        fileName: file?.file.name ?? "",
        fileKind: file?.kind ?? null,
        fileSize: file?.file.size ?? 0,
        rows: filled,
        addedAt: new Date().toISOString(),
        addedBy: operatorId,
      });
      resetForm();
      setAdding(false);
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
      title={t.templates.title}
      subtitle={t.templates.subtitle}
    >
      <ul className="border-line border-b">
        {templates.length === 0 && (
          <li className="text-ink-faint py-6 text-[15px]">
            {t.templates.empty}
          </li>
        )}
        {templates.map((template) => (
          <li
            key={template.id}
            className="border-line-soft flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 border-b border-dotted py-3.5 last:border-b-0"
          >
            <div className="min-w-0">
              <p className="text-[16px]">
                {lang === "ar" ? template.nameAr : template.name}
                <span className="text-ink-faint ms-2 text-[13.5px]">
                  {lang === "ar" ? template.name : template.nameAr}
                </span>
              </p>
              <p className="text-ink-faint mt-1 text-[12.5px]">
                {template.rows.length > 0 && (
                  <span className="tnum">
                    {num(template.rows.length)} {t.templates.rowCount}
                  </span>
                )}
                {template.rows.length > 0 && template.fileId && " · "}
                {template.fileId && (
                  <span>
                    {template.fileName}
                    <span className="tnum ms-1.5">
                      ({formatBytes(template.fileSize)})
                    </span>
                  </span>
                )}
                {" · "}
                <span className="tnum">{time(template.addedAt)}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              {template.fileId && (
                <button
                  type="button"
                  onClick={() =>
                    void downloadFile(template.fileId ?? "", template.fileName)
                  }
                  className="border-line hover:border-ink hover:bg-paper flex items-center gap-1.5 border px-3 py-2 text-[13px] transition-colors"
                >
                  <IconDownload width={15} height={15} />
                  {t.templates.download}
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setDeleteFor(template)}
                  aria-label={`${t.templates.delete} ${template.name}`}
                  className="border-line text-clay hover:border-clay hover:bg-clay-wash flex items-center gap-1.5 border px-3 py-2 text-[13px] transition-colors"
                >
                  <IconTrash width={15} height={15} />
                  {t.templates.delete}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {!canEdit ? (
        <p className="text-ink-faint mt-5 text-[13.5px]">
          {t.templates.readOnly}
        </p>
      ) : !adding ? (
        <button
          type="button"
          onClick={() => {
            resetForm();
            setAdding(true);
          }}
          className="bg-ink text-paper hover:bg-clay mt-6 flex items-center gap-2 px-4 py-3 text-[14.5px] transition-colors duration-200"
        >
          <IconPlus width={16} height={16} />
          {t.templates.add}
        </button>
      ) : (
        <div className="border-line bg-paper-deep mt-6 rounded-[3px] border px-4 py-4 sm:px-5">
          <h3 className="label-caps text-ink border-line flex items-baseline justify-between border-b pb-3">
            <span>{t.templates.add}</span>
            <button
              type="button"
              onClick={() => setAdding(false)}
              aria-label={t.common.cancel}
              className="text-ink-faint hover:text-clay rounded-none p-1 transition-colors"
            >
              <IconClose width={15} height={15} />
            </button>
          </h3>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label={`${t.templates.name} — EN`}
              dir="ltr"
              value={name}
              onChange={setName}
            />
            <Field
              label={`${t.templates.name} — AR`}
              dir="rtl"
              lang="ar"
              value={nameAr}
              onChange={setNameAr}
            />
          </div>

          <h4 className="label-caps text-ink-soft mt-6 flex items-baseline justify-between">
            <span>{t.templates.rows}</span>
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, emptyRow()])}
              className="text-ink-soft hover:text-clay flex items-center gap-1.5 rounded-none text-[12px] normal-case transition-colors"
            >
              <IconPlus width={14} height={14} />
              {t.results.addRow}
            </button>
          </h4>

          <div className="mt-2 overflow-x-auto">
            <div className="min-w-[38rem]">
              <div className="label-caps text-ink-faint grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_5.5rem_7.5rem_2rem] gap-2 pb-1.5">
                <span>{t.results.analyteEn}</span>
                <span>{t.results.analyteAr}</span>
                <span>{t.results.unit}</span>
                <span>{t.results.reference}</span>
                <span />
              </div>
              {rows.map((row, index) => (
                <div
                  key={row.id}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_5.5rem_7.5rem_2rem] items-center gap-2 py-1"
                >
                  <input
                    dir="ltr"
                    value={row.analyte}
                    onChange={(e) =>
                      setRows((prev) =>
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
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((entry, i) =>
                          i === index
                            ? { ...entry, analyteAr: e.target.value }
                            : entry,
                        ),
                      )
                    }
                    className={CELL}
                  />
                  <input
                    dir="ltr"
                    value={row.unit}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((entry, i) =>
                          i === index
                            ? { ...entry, unit: e.target.value }
                            : entry,
                        ),
                      )
                    }
                    className={CELL}
                  />
                  <input
                    dir="ltr"
                    value={row.reference}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((entry, i) =>
                          i === index
                            ? { ...entry, reference: e.target.value }
                            : entry,
                        ),
                      )
                    }
                    className={`${CELL} tnum`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setRows((prev) => prev.filter((_, i) => i !== index))
                    }
                    aria-label={t.results.removeRow}
                    className="text-ink-faint hover:text-clay rounded-none p-1 transition-colors"
                  >
                    <IconClose width={15} height={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT_ATTRIBUTE}
            onChange={(e) => pickFile(e.target.files)}
            className="hidden"
          />
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="border-line hover:border-ink hover:bg-paper flex items-center gap-2 border px-4 py-2.5 text-[14px] transition-colors duration-200"
            >
              <IconUpload width={16} height={16} />
              {t.templates.attach}
            </button>
            {file && (
              <span className="text-ink-soft flex items-center gap-2 text-[14px]">
                {file.file.name}
                <span className="tnum text-ink-faint text-[12.5px]">
                  {formatBytes(file.file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  aria-label={t.results.removeFile}
                  className="text-ink-faint hover:text-clay rounded-none p-1 transition-colors"
                >
                  <IconClose width={14} height={14} />
                </button>
              </span>
            )}
          </div>
          <p className="text-ink-faint mt-2 text-[12.5px]">
            {t.results.fileHint}
          </p>

          {error && (
            <p className="border-clay-soft bg-clay-wash text-clay mt-4 rounded-[3px] border px-4 py-3 text-[14px]">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="bg-ink text-paper hover:bg-clay mt-5 w-full px-5 py-3.5 text-[15px] transition-colors duration-200 disabled:opacity-60"
          >
            {busy ? t.results.saving : t.templates.save}
          </button>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteFor)}
        onClose={() => setDeleteFor(null)}
        onConfirm={() => {
          if (deleteFor) remove(deleteFor.id);
        }}
        title={t.templates.deleteTitle}
        body={t.templates.deleteBody}
        detail={
          deleteFor ? (lang === "ar" ? deleteFor.nameAr : deleteFor.name) : ""
        }
        confirmLabel={t.templates.delete}
        cancelLabel={t.common.cancel}
      />
    </Modal>
  );
}
