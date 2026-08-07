import { AnimatePresence, motion } from "framer-motion";
import { IconCheck } from "@/icons";

/** Transient confirmation shown after a ledger action. */
export function Toast({ message }: { message: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.24 }}
          className="bg-ink text-paper fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-[3px] px-5 py-3 text-[14px] shadow-[0_18px_40px_-24px_rgba(42,33,26,0.8)]"
        >
          <IconCheck width={16} height={16} />
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
