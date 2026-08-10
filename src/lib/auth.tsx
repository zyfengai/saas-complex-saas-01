import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

export type Role = "super_admin" | "sub_admin" | "technician" | "doctor" | "staff"

export interface LabUser {
  id: string
  nameEn: string
  nameAr: string
  role: Role
}

/** Seed staff directory. PINs are set on first run and can only be changed by the super admin. */
export const USERS: LabUser[] = [
  { id: "ibrahim", nameEn: "Admin Ibrahim", nameAr: "المدير إبراهيم", role: "super_admin" },
  { id: "khalid", nameEn: "Khalid Nasser", nameAr: "خالد ناصر", role: "sub_admin" },
  { id: "lina", nameEn: "Lina Hassan", nameAr: "لينا حسن", role: "technician" },
  { id: "samer", nameEn: "Dr. Samer Al-Mutairi", nameAr: "د. سامر المطيري", role: "doctor" },
  { id: "sara", nameEn: "Sara Omar", nameAr: "سارة عمر", role: "staff" },
]

export const ROLE_MODULES: Record<Role, string[]> = {
  super_admin: ["registry", "tests", "results", "payments", "finance", "labels", "settings"],
  sub_admin: ["registry", "tests", "payments", "finance", "labels", "settings"],
  technician: ["tests", "results", "labels"],
  doctor: ["results", "registry"],
  staff: ["registry", "payments", "finance", "labels"],
}

const CRED_KEY = "alshifa.credentials.v1"
const DEFAULT_SYSTEM_PASSWORD = "alshifa-2025"
const DEFAULT_PINS: Record<string, string> = {
  ibrahim: "1111",
  khalid: "2222",
  lina: "3333",
  samer: "4444",
  sara: "5555",
}

const IDLE_LIMIT_MS = 2 * 60 * 1000

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

interface CredStore {
  salt: string
  system: string
  pins: Record<string, string>
}

async function loadStore(): Promise<CredStore> {
  const raw = localStorage.getItem(CRED_KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as CredStore
    } catch {
      /* fall through to reseed */
    }
  }
  const salt = crypto.randomUUID()
  const store: CredStore = { salt, system: "", pins: {} }
  store.system = await sha256(salt + DEFAULT_SYSTEM_PASSWORD)
  for (const [id, pin] of Object.entries(DEFAULT_PINS)) {
    store.pins[id] = await sha256(salt + pin)
  }
  localStorage.setItem(CRED_KEY, JSON.stringify(store))
  return store
}

type Phase = "boot" | "system" | "user" | "app" | "locked"

interface Auth {
  phase: Phase
  currentUser: LabUser | null
  verifySystemPassword: (pw: string) => Promise<boolean>
  unlockSystem: () => void
  signIn: (user: LabUser, pin: string) => Promise<boolean>
  unlockWithPin: (pin: string) => Promise<boolean>
  signOut: () => void
  lock: () => void
  changeSystemPassword: (current: string, next: string) => Promise<boolean>
  changeUserPin: (userId: string, nextPin: string) => Promise<boolean>
}

const Ctx = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("boot")
  const [currentUser, setCurrentUser] = useState<LabUser | null>(null)
  const storeRef = useRef<CredStore | null>(null)
  const idleTimer = useRef<number | null>(null)

  useEffect(() => {
    loadStore().then((s) => {
      storeRef.current = s
      setPhase("system")
    })
  }, [])

  const lock = useCallback(() => {
    setPhase((p) => (p === "app" ? "locked" : p))
  }, [])

  // Idle lock: any interaction resets a 2-minute timer; expiry locks to the PIN screen.
  useEffect(() => {
    if (phase !== "app") return
    const reset = () => {
      if (idleTimer.current) window.clearTimeout(idleTimer.current)
      idleTimer.current = window.setTimeout(lock, IDLE_LIMIT_MS)
    }
    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "wheel"] as const
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    return () => {
      events.forEach((e) => window.removeEventListener(e, reset))
      if (idleTimer.current) window.clearTimeout(idleTimer.current)
    }
  }, [phase, lock])

  const value = useMemo<Auth>(
    () => ({
      phase,
      currentUser,
      verifySystemPassword: async (pw) => {
        const s = storeRef.current
        if (!s) return false
        const ok = (await sha256(s.salt + pw)) === s.system
        if (ok) setPhase("user")
        return ok
      },
      unlockSystem: () => setPhase("user"),
      signIn: async (user, pin) => {
        const s = storeRef.current
        if (!s) return false
        const ok = (await sha256(s.salt + pin)) === s.pins[user.id]
        if (ok) {
          setCurrentUser(user)
          setPhase("app")
        }
        return ok
      },
      unlockWithPin: async (pin) => {
        const s = storeRef.current
        if (!s || !currentUser) return false
        const ok = (await sha256(s.salt + pin)) === s.pins[currentUser.id]
        if (ok) setPhase("app")
        return ok
      },
      signOut: () => {
        setCurrentUser(null)
        setPhase("system")
      },
      lock,
      changeSystemPassword: async (current, next) => {
        const s = storeRef.current
        if (!s || !next.trim()) return false
        if ((await sha256(s.salt + current)) !== s.system) return false
        s.system = await sha256(s.salt + next.trim())
        localStorage.setItem(CRED_KEY, JSON.stringify(s))
        return true
      },
      changeUserPin: async (userId, nextPin) => {
        const s = storeRef.current
        if (!s || !/^\d{4,8}$/.test(nextPin)) return false
        s.pins[userId] = await sha256(s.salt + nextPin)
        localStorage.setItem(CRED_KEY, JSON.stringify(s))
        return true
      },
    }),
    [phase, currentUser, lock],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useAuth outside AuthProvider")
  return ctx
}
