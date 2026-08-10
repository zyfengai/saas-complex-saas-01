import { useState } from "react"
import { motion } from "framer-motion"
import { useAuth } from "@/lib/auth"
import { useI18n } from "@/lib/i18n"
import { PinInput } from "@/components/PinInput"
import { IconLock, IconArrowLeft } from "@/icons"

export function LockedGate() {
  const { currentUser, unlockWithPin, signOut } = useAuth()
  const { t, lang } = useI18n()
  const [pin, setPin] = useState("")
  const [error, setError] = useState(false)

  async function trySubmit(nextPin: string) {
    if (nextPin.length < 4) return
    const ok = await unlockWithPin(nextPin)
    if (!ok) {
      setError(true)
      setPin("")
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-5 py-10">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md rounded-sm border border-hairline bg-card px-8 py-10 text-center sm:px-10"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
          <IconLock width={20} height={20} />
        </div>
        <h1 className="mt-5 font-display text-2xl text-ink">{t("lockedTitle")}</h1>
        <p className="mt-2 text-sm text-ink-faint">{t("lockedSub")}</p>

        <div className="my-7 h-px bg-hairline" />

        <div className="flex flex-col items-center gap-1">
          <span className="font-display text-lg text-ink">
            {currentUser ? (lang === "ar" ? currentUser.nameAr : currentUser.nameEn) : ""}
          </span>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3">
          <span className="smallcaps text-ink-soft">{t("pinLabel")}</span>
          <PinInput
            length={4}
            value={pin}
            onChange={(v) => {
              setPin(v)
              setError(false)
              if (v.length === 4) trySubmit(v)
            }}
            onSubmit={() => trySubmit(pin)}
            autoFocus
            error={error}
          />
        </div>

        {error && (
          <p className="mt-4 text-xs text-registrar-deep" role="alert">
            {t("wrongPin")}
          </p>
        )}

        <button
          onClick={signOut}
          className="ledger-btn mt-6 inline-flex items-center gap-1.5 text-xs text-ink-faint hover:text-registrar-deep"
        >
          <IconArrowLeft width={14} height={14} />
          {t("backToUsers")}
        </button>
      </motion.div>
    </div>
  )
}
