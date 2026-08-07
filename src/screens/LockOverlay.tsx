import { motion } from "framer-motion";
import { useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { PinField } from "@/components/PinField";
import { useI18n } from "@/i18n";
import { IconLock } from "@/icons";

export function LockOverlay() {
  const { t, lang } = useI18n();
  const { user, submitPin, signOut } = useAuth();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const attempt = async (value: string) => {
    if (busy) return;
    setBusy(true);
    const ok = await submitPin(value);
    setBusy(false);
    if (!ok) {
      setError(true);
      setPin("");
    }
  };

  return (
    <div className="bg-paper fixed inset-0 z-[60] flex items-center justify-center px-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 0.61, 0.36, 1] }}
        className="border-line bg-paper-deep/60 w-full max-w-[420px] rounded-[4px] border p-7 md:p-9"
      >
        <span className="border-line text-ink-soft mb-6 flex h-11 w-11 items-center justify-center rounded-[3px] border">
          <IconLock width={20} height={20} />
        </span>

        <h1 className="font-display text-[28px] leading-[1.15]">
          {t.gate.lockedTitle}
        </h1>
        <p className="text-ink-soft mt-2.5 text-[14px] leading-relaxed">
          {t.gate.lockedSubtitle}
        </p>

        {user && (
          <p className="border-line mt-5 border-t pt-5 text-[15px]">
            {lang === "ar" ? user.nameAr : user.name}
            <span className="label-caps text-ink-faint block">
              {t.roles[user.role]}
            </span>
          </p>
        )}

        <div className="mt-6">
          <PinField
            label={t.gate.lockedAction}
            value={pin}
            invalid={error}
            onChange={(next) => {
              setPin(next);
              setError(false);
            }}
            onComplete={attempt}
          />
        </div>

        <p className="text-clay mt-3 min-h-[1.25rem] text-[13px]">
          {error ? t.gate.pinError : ""}
        </p>

        <button
          type="button"
          onClick={signOut}
          className="label-caps text-ink-faint hover:text-ink mt-4 underline underline-offset-4 transition-colors"
        >
          {t.topbar.signOut}
        </button>
      </motion.div>
    </div>
  );
}
