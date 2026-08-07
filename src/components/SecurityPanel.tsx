import { useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { USERS } from "@/auth/roles";
import { updatePin, updateSystemPassword } from "@/auth/store";
import { Modal } from "@/components/Modal";
import { SecretInput } from "@/components/SecretInput";
import { useI18n } from "@/i18n";
import { IconCheck, IconShield } from "@/icons";

export function SecurityPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const { can } = useAuth();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [pinTarget, setPinTarget] = useState<string | null>(null);
  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState("");
  const [pinMessage, setPinMessage] = useState("");

  if (!can("security.manage")) return null;

  const savePassword = async () => {
    setPasswordMessage("");
    setPasswordError("");
    if (next.length < 8) {
      setPasswordError(t.security.tooShort);
      return;
    }
    if (next !== confirm) {
      setPasswordError(t.security.mismatch);
      return;
    }
    const ok = await updateSystemPassword(current, next);
    if (!ok) {
      setPasswordError(t.security.wrongCurrent);
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setPasswordMessage(t.security.passwordUpdated);
  };

  const savePin = async () => {
    setPinMessage("");
    setPinError("");
    if (!/^\d{4}$/.test(pinValue) || !pinTarget) {
      setPinError(t.security.pinLength);
      return;
    }
    await updatePin(pinTarget, pinValue);
    setPinTarget(null);
    setPinValue("");
    setPinMessage(t.security.pinUpdated);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.security.title}
      subtitle={t.security.subtitle}
      width="lg"
    >
      <section aria-labelledby="sec-password">
        <h3
          id="sec-password"
          className="label-caps text-ink flex items-center gap-2"
        >
          <IconShield width={15} height={15} />
          {t.security.systemSection}
        </h3>

        <div className="mt-4 space-y-4">
          <SecretInput
            label={t.security.currentPassword}
            value={current}
            onChange={(v) => {
              setCurrent(v);
              setPasswordError("");
            }}
          />
          <SecretInput
            label={t.security.newPassword}
            value={next}
            onChange={(v) => {
              setNext(v);
              setPasswordError("");
            }}
          />
          <SecretInput
            label={t.security.confirmPassword}
            value={confirm}
            onChange={(v) => {
              setConfirm(v);
              setPasswordError("");
            }}
          />

          {passwordError && (
            <p className="text-clay text-[13px]">{passwordError}</p>
          )}
          {passwordMessage && (
            <p className="text-moss flex items-center gap-2 text-[13px]">
              <IconCheck width={15} height={15} />
              {passwordMessage}
            </p>
          )}

          <button
            type="button"
            onClick={savePassword}
            className="bg-ink text-paper hover:bg-clay px-5 py-3 text-[15px] transition-colors duration-200"
          >
            {t.security.savePassword}
          </button>
        </div>
      </section>

      <section
        aria-labelledby="sec-pins"
        className="border-line mt-9 border-t pt-8"
      >
        <h3 id="sec-pins" className="label-caps text-ink">
          {t.security.pinSection}
        </h3>

        {pinMessage && (
          <p className="text-moss mt-3 flex items-center gap-2 text-[13px]">
            <IconCheck width={15} height={15} />
            {pinMessage}
          </p>
        )}

        <ul className="divide-line border-line mt-4 divide-y border-y">
          {USERS.map((user) => (
            <li key={user.id} className="py-3.5">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate text-[15px]">
                    {lang === "ar" ? user.nameAr : user.name}
                  </p>
                  <p className="label-caps text-ink-faint">
                    {t.roles[user.role]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPinTarget(pinTarget === user.id ? null : user.id);
                    setPinValue("");
                    setPinError("");
                  }}
                  className="border-line hover:border-ink shrink-0 border px-3.5 py-2 text-[13px] transition-colors duration-150"
                >
                  {t.security.resetPin}
                </button>
              </div>

              {pinTarget === user.id && (
                <div className="mt-4 flex flex-wrap items-end gap-3">
                  <div className="min-w-[160px] flex-1">
                    <label
                      htmlFor={`pin-${user.id}`}
                      className="label-caps text-ink-soft block"
                    >
                      {t.security.newPin}
                    </label>
                    <input
                      id={`pin-${user.id}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      autoComplete="off"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      value={pinValue}
                      onChange={(e) => {
                        setPinValue(
                          e.target.value.replace(/\D/g, "").slice(0, 4),
                        );
                        setPinError("");
                      }}
                      className="pin-mask border-line focus:border-ink bg-paper mt-2 h-11 w-full border px-3 tracking-[0.4em]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={savePin}
                    className="bg-ink text-paper hover:bg-clay h-11 px-5 text-[14px] transition-colors duration-200"
                  >
                    {t.security.save}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>

        {pinError && <p className="text-clay mt-3 text-[13px]">{pinError}</p>}
      </section>
    </Modal>
  );
}
