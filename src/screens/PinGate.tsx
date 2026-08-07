import { useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { DEFAULT_PINS, USERS } from "@/auth/roles";
import { PinField } from "@/components/PinField";
import { SHOW_SEED_HINTS } from "@/config";
import { useI18n } from "@/i18n";
import { IconLock, IconUser } from "@/icons";
import { GateShell } from "./GateShell";

export function PinGate() {
  const { t, lang } = useI18n();
  const { pendingUser, selectUser, submitPin } = useAuth();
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

  if (!pendingUser) {
    return (
      <GateShell title={t.gate.pinTitle} subtitle={t.gate.pinSubtitle}>
        <ul className="border-line divide-line divide-y border-y">
          {USERS.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                onClick={() => selectUser(user.id)}
                className="hover:bg-paper-deep group flex w-full items-center gap-3 py-3.5 text-start transition-colors duration-150"
              >
                <span className="border-line text-ink-soft group-hover:border-ink/40 flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border">
                  <IconUser width={17} height={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">
                    {lang === "ar" ? user.nameAr : user.name}
                  </span>
                  <span className="label-caps text-ink-faint block">
                    {t.roles[user.role]}
                  </span>
                </span>
                {SHOW_SEED_HINTS && (
                  <span className="label-caps text-ink-faint tnum tracking-[0.2em]">
                    {DEFAULT_PINS[user.id]}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </GateShell>
    );
  }

  return (
    <GateShell
      title={lang === "ar" ? pendingUser.nameAr : pendingUser.name}
      subtitle={t.roles[pendingUser.role]}
    >
      <PinField
        label={t.gate.pinLabel}
        value={pin}
        invalid={error}
        onChange={(next) => {
          setPin(next);
          setError(false);
        }}
        onComplete={attempt}
      />

      <p className="text-clay mt-3 min-h-[1.25rem] text-[13px]">
        {error ? t.gate.pinError : ""}
      </p>

      <p className="text-ink-soft mt-4 flex items-start gap-2 text-[13px] leading-relaxed">
        <IconLock width={15} height={15} className="mt-[3px] shrink-0" />
        {t.gate.pinNotStored}
      </p>

      <button
        type="button"
        onClick={() => {
          selectUser(null);
          setPin("");
          setError(false);
        }}
        className="label-caps text-ink-faint hover:text-ink mt-6 underline underline-offset-4 transition-colors"
      >
        {t.gate.changeUser}
      </button>
    </GateShell>
  );
}
