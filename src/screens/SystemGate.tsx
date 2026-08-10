import { useState, type FormEvent } from "react"
import { motion } from "framer-motion"
import { useAuth } from "@/lib/auth"
import { useI18n } from "@/lib/i18n"
import { IconFlask, IconLock, IconGlobe } from "@/icons"

export function SystemGate() {
  const { verifySystemPassword } = useAuth()
  const { t, lang, setLang, dir } = useI18n()
  const [pw, setPw] = useState("")
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const ok = await verifySystemPassword(pw)
    setBusy(false)
    if (!ok) {
      setError(true)
      setPw("")
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="w-full max-w-md rounded-sm border border-hairline bg-card px-8 py-10 shadow-[0_1px_0_rgba(27,23,18,0.04)] sm:px-10"
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className="ledger-btn flex items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 py-1 text-ink-soft hover:bg-paper-deep"
            aria-label="toggle language"
          >
            <IconGlobe width={15} height={15} />
            <span className="smallcaps">{lang === "en" ? "AR" : "EN"}</span>
          </button>
        </div>

        <div className="mt-2 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
            <IconFlask width={26} height={26} />
          </div>
          <h1 className="mt-5 font-display text-3xl leading-tight text-ink">{t("systemGateTitle")}</h1>
          <p className="smallcaps mt-2 text-ink-faint">{t("systemGateSub")}</p>
        </div>

        <div className="my-8 h-px bg-hairline" />

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2">
            <span className="smallcaps text-ink-soft">{t("systemPasswordLabel")}</span>
            <div className="relative">
              <span className={`pointer-events-none absolute inset-y-0 flex items-center text-ink-faint ${dir === "rtl" ? "right-3" : "left-3"}`}>
                <IconLock width={16} height={16} />
              </span>
              <input
                type="password"
                autoFocus
                value={pw}
                onChange={(e) => {
                  setPw(e.target.value)
                  setError(false)
                }}
                className={`ledger-input w-full rounded-sm py-3 text-sm ${dir === "rtl" ? "pe-9 ps-3" : "ps-9 pe-3"}`}
                placeholder="••••••••"
              />
            </div>
          </label>
          <p className="text-xs text-ink-faint">{t("systemPasswordHint")}</p>
          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-sm border border-registrar/30 bg-registrar/5 px-3 py-2 text-xs text-registrar-deep"
              role="alert"
            >
              {t("wrongSystemPassword")}
            </motion.p>
          )}
          <button
            type="submit"
            disabled={busy || !pw}
            className="ledger-btn mt-2 rounded-sm bg-registrar px-4 py-3 text-sm font-medium tracking-wide text-card hover:bg-registrar-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("systemPasswordCta")}
          </button>
        </form>
      </motion.div>
    </div>
  )
}
