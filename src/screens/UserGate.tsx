import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth, USERS, type LabUser } from "@/lib/auth"
import { useI18n } from "@/lib/i18n"
import { PinInput } from "@/components/PinInput"
import { IconUsers, IconArrowLeft } from "@/icons"

const roleKey = {
  super_admin: "role_super_admin",
  sub_admin: "role_sub_admin",
  technician: "role_technician",
  doctor: "role_doctor",
  staff: "role_staff",
} as const

export function UserGate() {
  const { signIn } = useAuth()
  const { t, lang } = useI18n()
  const [selected, setSelected] = useState<LabUser | null>(null)
  const [pin, setPin] = useState("")
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setPin("")
    setError(false)
  }, [selected])

  async function trySubmit(nextPin: string) {
    if (!selected || nextPin.length < 4) return
    setBusy(true)
    const ok = await signIn(selected, nextPin)
    setBusy(false)
    if (!ok) {
      setError(true)
      setPin("")
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-5 py-10">
      <div className="w-full max-w-lg rounded-sm border border-hairline bg-card px-8 py-10 sm:px-10">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
            <IconUsers width={20} height={20} />
          </div>
          <h1 className="mt-4 font-display text-2xl text-ink">{t("selectStaff")}</h1>
        </div>

        <div className="my-7 h-px bg-hairline" />

        <AnimatePresence mode="wait">
          {!selected ? (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {USERS.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setSelected(u)}
                  className="ledger-btn flex items-center gap-3 rounded-sm border border-hairline-strong bg-paper px-4 py-3 text-left hover:border-registrar/50 hover:bg-registrar/[0.04]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-registrar/10 font-display text-sm text-registrar-deep">
                    {(lang === "ar" ? u.nameAr : u.nameEn).trim()[0]}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-sm font-medium text-ink">{lang === "ar" ? u.nameAr : u.nameEn}</span>
                    <span className="smallcaps text-ink-faint">{t(roleKey[u.role])}</span>
                  </span>
                </button>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="pin"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-6"
            >
              <div className="flex flex-col items-center gap-1">
                <span className="font-display text-lg text-ink">{lang === "ar" ? selected.nameAr : selected.nameEn}</span>
                <span className="smallcaps text-ink-faint">{t(roleKey[selected.role])}</span>
              </div>

              <div className="flex flex-col items-center gap-3">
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
                <p className="text-xs text-registrar-deep" role="alert">
                  {t("wrongPin")}
                </p>
              )}

              <button
                onClick={() => setSelected(null)}
                disabled={busy}
                className="ledger-btn flex items-center gap-1.5 text-xs text-ink-faint hover:text-registrar-deep"
              >
                <IconArrowLeft width={14} height={14} />
                {t("backToUsers")}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
