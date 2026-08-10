import { NavLink, Outlet, useNavigate } from "react-router-dom"
import { useState } from "react"
import { useAuth, ROLE_MODULES } from "@/lib/auth"
import { useI18n, type TKey } from "@/lib/i18n"
import {
  IconFlask,
  IconGlobe,
  IconChevronDown,
  IconSignOut,
  IconLock,
  IconUsers,
  IconTestTube,
  IconClipboard,
  IconCard,
  IconChart,
  IconPrinter,
  IconSettings,
} from "@/icons"

const roleKey = {
  super_admin: "role_super_admin",
  sub_admin: "role_sub_admin",
  technician: "role_technician",
  doctor: "role_doctor",
  staff: "role_staff",
} as const

const MODULES: { key: string; path: string; label: TKey; icon: typeof IconUsers }[] = [
  { key: "registry", path: "/registry", label: "navRegistry", icon: IconUsers },
  { key: "tests", path: "/tests", label: "navTests", icon: IconTestTube },
  { key: "results", path: "/results", label: "navResults", icon: IconClipboard },
  { key: "payments", path: "/payments", label: "navPayments", icon: IconCard },
  { key: "finance", path: "/finance", label: "navFinance", icon: IconChart },
  { key: "labels", path: "/labels", label: "navLabels", icon: IconPrinter },
  { key: "settings", path: "/settings", label: "navSettings", icon: IconSettings },
]

export function Shell() {
  const { currentUser, signOut, lock } = useAuth()
  const { t, lang, setLang } = useI18n()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  if (!currentUser) return null
  const visible = MODULES.filter((m) => ROLE_MODULES[currentUser.role].includes(m.key))

  const today = new Date().toLocaleDateString(lang === "ar" ? "ar-SA" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  })

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-hairline bg-card">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
              <IconFlask width={18} height={18} />
            </span>
            <div className="flex flex-col">
              <h1 className="font-display text-xl leading-tight text-ink sm:text-2xl">{t("mastheadTitle")}</h1>
              <span className="smallcaps text-ink-faint">
                {t("dateLabel")} {today}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              className="ledger-btn flex items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 py-1.5 text-ink-soft hover:bg-paper-deep"
            >
              <IconGlobe width={15} height={15} />
              <span className="smallcaps">{lang === "en" ? "AR" : "EN"}</span>
            </button>

            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="ledger-btn flex items-center gap-2 rounded-sm border border-hairline-strong bg-paper px-3 py-1.5 hover:bg-paper-deep"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-registrar/10 font-display text-xs text-registrar-deep">
                  {(lang === "ar" ? currentUser.nameAr : currentUser.nameEn).trim()[0]}
                </span>
                <span className="flex flex-col items-start">
                  <span className="text-xs font-medium text-ink">{lang === "ar" ? currentUser.nameAr : currentUser.nameEn}</span>
                  <span className="smallcaps text-[10px] text-ink-faint">{t(roleKey[currentUser.role])}</span>
                </span>
                <IconChevronDown width={14} height={14} className="text-ink-faint" />
              </button>

              {menuOpen && (
                <div className="absolute end-0 z-20 mt-2 w-48 rounded-sm border border-hairline bg-card py-1 shadow-lg">
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      lock()
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2.5 text-start text-sm text-ink-soft hover:bg-paper-deep"
                  >
                    <IconLock width={15} height={15} />
                    {t("lockNow")}
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      signOut()
                      navigate("/")
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2.5 text-start text-sm text-registrar-deep hover:bg-registrar/5"
                  >
                    <IconSignOut width={15} height={15} />
                    {t("signOut")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <nav className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-5 sm:px-8">
          {visible.map((m) => (
            <NavLink
              key={m.key}
              to={m.path}
              className={({ isActive }) =>
                `ledger-btn flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-3 text-sm ${
                  isActive
                    ? "border-registrar text-registrar-deep font-medium"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`
              }
            >
              <m.icon width={16} height={16} />
              {t(m.label)}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  )
}
