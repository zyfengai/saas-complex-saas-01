import { useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { DEFAULT_SYSTEM_PASSWORD } from "@/auth/roles";
import { SecretInput } from "@/components/SecretInput";
import { SHOW_SEED_HINTS } from "@/config";
import { useI18n } from "@/i18n";
import { IconArrow } from "@/icons";
import { GateShell } from "./GateShell";

export function SystemGate() {
  const { t } = useI18n();
  const { unlockSystem } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!password || busy) return;
    setBusy(true);
    const ok = await unlockSystem(password);
    setBusy(false);
    if (!ok) {
      setError(true);
      setPassword("");
    }
  };

  return (
    <GateShell
      title={t.gate.systemTitle}
      subtitle={t.gate.systemSubtitle}
      footer={
        SHOW_SEED_HINTS ? (
          <p className="label-caps text-ink-faint">
            Seed system password —{" "}
            <span className="tracking-normal">{DEFAULT_SYSTEM_PASSWORD}</span>
          </p>
        ) : undefined
      }
    >
      <SecretInput
        label={t.gate.systemLabel}
        value={password}
        autoFocus
        invalid={error}
        onEnter={submit}
        onChange={(next) => {
          setPassword(next);
          setError(false);
        }}
      />

      {error && (
        <p className="text-clay mt-3 text-[13px]">{t.gate.systemError}</p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={!password || busy}
        className="bg-ink text-paper hover:bg-clay mt-6 flex w-full items-center justify-center gap-2.5 px-5 py-3.5 text-[15px] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-35"
      >
        {t.gate.systemAction}
        <IconArrow width={18} height={18} className="rtl:rotate-180" />
      </button>
    </GateShell>
  );
}
