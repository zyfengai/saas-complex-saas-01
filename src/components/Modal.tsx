import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { IconClose } from "@/icons";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  width?: "sm" | "lg" | "xl";
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = "sm",
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            className="bg-ink/35 absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={[
              "bg-paper border-line relative w-full rounded-[4px] border shadow-[0_24px_60px_-30px_rgba(42,33,26,0.5)]",
              width === "xl"
                ? "max-w-4xl"
                : width === "lg"
                  ? "max-w-2xl"
                  : "max-w-md",
            ].join(" ")}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <div className="border-line flex items-start justify-between gap-6 border-b px-6 py-5">
              <div>
                <h2 className="font-display text-[22px] leading-tight">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-ink-soft mt-1 text-[13px]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-ink-faint hover:text-ink -me-1 -mt-1 p-1 transition-colors"
                aria-label="Close"
              >
                <IconClose />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
