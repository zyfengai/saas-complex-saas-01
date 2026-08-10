import { useState, type FormEvent } from "react"
import { useAuth, USERS } from "@/lib/auth"
import { useI18n } from "@/lib/i18n"
import { IconSettings, IconLock } from "@/icons"

const roleKey = {
  super_admin: "role_super_admin",
  sub_admin: "role_sub_admin",
  technician: "role_technician",
  doctor: "role_doctor",
  staff: "role_staff",
} as const

export function Settings() {
  const { currentUser, changeSystemPassword, changeUserPin } = useAuth()
  const { t } = useI18n()

  if (!currentUser) return null

  if (currentUser.role !== "super_admin") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-sm border border-dashed border-hairline-strong bg-card px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-registrar/25 bg-registrar/5 text-registrar">
          <IconLock width={22} height={22} />
        </span>
        <h2 className="font-display text-2xl text-ink">{t("securitySettings")}</h2>
        <p className="max-w-sm text-sm text-ink-faint">{t("secOnlyAdmin")}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-registrar/25 bg-registrar/5 text-registrar">
          <IconSettings width={18} height={18} />
        </span>
        <div>
          <h2 className="font-display text-xl text-ink">{t("securitySettings")}</h2>
          <p className="text-xs text-ink-faint">{t("secOnlyAdmin")}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SystemPasswordCard changeSystemPassword={changeSystemPassword} />
        <UserPinCard changeUserPin={changeUserPin} />
      </div>
    </div>
  )
}

function SystemPasswordCard({
  changeSystemPassword,
}: {
  changeSystemPassword: (current: string, next: string) => Promise<boolean>
}) {
  const { t } = useI18n()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle")

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const ok = await changeSystemPassword(current, next)
    setStatus(ok ? "ok" : "error")
    if (ok) {
      setCurrent("")
      setNext("")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-sm border border-hairline bg-card p-5">
      <h3 className="smallcaps text-ink-soft">{t("secSystemPassword")}</h3>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secCurrentSystem")}</span>
        <input
          type="password"
          autoComplete="off"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secNewSystem")}</span>
        <input
          type="password"
          autoComplete="off"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
        />
      </label>
      {status === "ok" && <p className="text-xs text-registrar-deep">{t("secSaved")}</p>}
      {status === "error" && <p className="text-xs text-registrar-deep">{t("secError")}</p>}
      <button
        type="submit"
        disabled={!current || !next}
        className="ledger-btn self-start rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep disabled:opacity-50"
      >
        {t("secSave")}
      </button>
    </form>
  )
}

function UserPinCard({ changeUserPin }: { changeUserPin: (userId: string, next: string) => Promise<boolean> }) {
  const { t, lang } = useI18n()
  const [userId, setUserId] = useState(USERS[0].id)
  const [pin, setPin] = useState("")
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle")

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const ok = await changeUserPin(userId, pin)
    setStatus(ok ? "ok" : "error")
    if (ok) setPin("")
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-sm border border-hairline bg-card p-5">
      <h3 className="smallcaps text-ink-soft">{t("secUserPin")}</h3>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secSelectUser")}</span>
        <select value={userId} onChange={(e) => setUserId(e.target.value)} className="ledger-input rounded-sm px-3 py-2.5 text-sm">
          {USERS.map((u) => (
            <option key={u.id} value={u.id}>
              {lang === "ar" ? u.nameAr : u.nameEn} — {t(roleKey[u.role])}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-faint">{t("secNewPin")}</span>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
        />
      </label>
      {status === "ok" && <p className="text-xs text-registrar-deep">{t("secSaved")}</p>}
      {status === "error" && <p className="text-xs text-registrar-deep">{t("secError")}</p>}
      <button
        type="submit"
        disabled={pin.length < 4}
        className="ledger-btn self-start rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep disabled:opacity-50"
      >
        {t("secSave")}
      </button>
    </form>
  )
}
