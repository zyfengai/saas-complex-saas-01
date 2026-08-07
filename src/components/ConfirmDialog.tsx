import { Modal } from "@/components/Modal";

/** Red is kept for destructive acts; signing off and handing over are not. */
const TONE = {
  danger: "bg-clay text-paper hover:bg-ink",
  affirm: "bg-moss text-paper hover:bg-ink",
  notice: "bg-amber text-paper hover:bg-ink",
};

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  cancelLabel,
  detail,
  tone = "danger",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  detail?: string;
  tone?: keyof typeof TONE;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {detail && (
        <p className="border-line bg-paper-deep mb-5 rounded-[3px] border px-4 py-3 text-[15px] whitespace-pre-line">
          {detail}
        </p>
      )}
      <p className="text-ink-soft text-[15px] leading-relaxed">{body}</p>

      <div className="mt-7 flex gap-3">
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200 ${TONE[tone]}`}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {cancelLabel}
        </button>
      </div>
    </Modal>
  );
}
