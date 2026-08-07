import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Wordmark } from "@/components/Wordmark";

export function GateShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between px-5 py-4 md:px-10">
        <Wordmark />
        <LanguageToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
          className="border-line bg-paper-deep/60 w-full max-w-[420px] rounded-[4px] border p-7 md:p-9"
        >
          <h1 className="font-display text-[30px] leading-[1.15] tracking-[-0.01em]">
            {title}
          </h1>
          <p className="text-ink-soft mt-2.5 text-[14px] leading-relaxed">
            {subtitle}
          </p>
          <div className="mt-7">{children}</div>
        </motion.div>
      </div>

      {footer && (
        <div className="border-line mx-auto w-full max-w-[1400px] border-t px-5 py-5 md:px-10">
          {footer}
        </div>
      )}
    </div>
  );
}
