import { Modal } from "@/components/Modal";

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  cancelLabel,
  detail,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  detail?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {detail && (
        <p className="border-line bg-paper-deep mb-5 rounded-[3px] border px-4 py-3 text-[15px]">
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
          className="bg-clay text-paper hover:bg-ink flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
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
