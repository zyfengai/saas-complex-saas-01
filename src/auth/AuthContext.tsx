import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { roleCan, USERS, type LabUser, type Permission } from "./roles";
import { pinReference, verifyPin, verifySystemPassword } from "./store";
import { IdleProvider } from "./IdleContext";

export const IDLE_TIMEOUT_MS = 2 * 60 * 1000;

const SYSTEM_FLAG = "lm.system";
const USER_FLAG = "lm.user";

export type AuthPhase = "system" | "pin" | "locked" | "ready";

type AuthValue = {
  phase: AuthPhase;
  user: LabUser | null;
  /**
   * Stamp of the PIN this session was opened with, written onto every audit
   * line. The PIN itself is never held anywhere.
   */
  pinRef: string;
  /** The user waiting at the PIN prompt, if one was already selected. */
  pendingUser: LabUser | null;
  unlockSystem: (password: string) => Promise<boolean>;
  selectUser: (userId: string | null) => void;
  submitPin: (pin: string) => Promise<boolean>;
  lockNow: () => void;
  signOut: () => void;
  can: (permission: Permission) => boolean;
};

const AuthContext = createContext<AuthValue | null>(null);

function findUser(id: string | null): LabUser | null {
  return USERS.find((u) => u.id === id) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [systemUnlocked, setSystemUnlocked] = useState(
    () => window.sessionStorage.getItem(SYSTEM_FLAG) === "1",
  );
  const [pendingUser, setPendingUser] = useState<LabUser | null>(() =>
    findUser(window.sessionStorage.getItem(USER_FLAG)),
  );
  // The signed-in identity lives in memory only. A refresh always returns to
  // the PIN prompt, and the PIN itself is never persisted anywhere.
  const [user, setUser] = useState<LabUser | null>(null);
  const [pinRef, setPinRef] = useState("");
  const [locked, setLocked] = useState(false);

  const phase: AuthPhase = !systemUnlocked
    ? "system"
    : !user
      ? "pin"
      : locked
        ? "locked"
        : "ready";

  useEffect(() => {
    if (systemUnlocked) window.sessionStorage.setItem(SYSTEM_FLAG, "1");
    else window.sessionStorage.removeItem(SYSTEM_FLAG);
  }, [systemUnlocked]);

  useEffect(() => {
    if (pendingUser) window.sessionStorage.setItem(USER_FLAG, pendingUser.id);
    else window.sessionStorage.removeItem(USER_FLAG);
  }, [pendingUser]);

  const unlockSystem = useCallback(async (password: string) => {
    const ok = await verifySystemPassword(password);
    if (ok) setSystemUnlocked(true);
    return ok;
  }, []);

  const selectUser = useCallback((userId: string | null) => {
    setPendingUser(findUser(userId));
  }, []);

  const submitPin = useCallback(
    async (pin: string) => {
      const target = user ?? pendingUser;
      if (!target) return false;
      const ok = await verifyPin(target.id, pin);
      if (ok) {
        setUser(target);
        setPinRef(await pinReference(target.id));
        setLocked(false);
      }
      return ok;
    },
    [user, pendingUser],
  );

  const lockNow = useCallback(() => setLocked(true), []);

  const signOut = useCallback(() => {
    setUser(null);
    setPinRef("");
    setLocked(false);
    setPendingUser(null);
  }, []);

  const can = useCallback(
    (permission: Permission) => (user ? roleCan(user.role, permission) : false),
    [user],
  );

  const value = useMemo<AuthValue>(
    () => ({
      phase,
      user,
      pinRef,
      pendingUser,
      unlockSystem,
      selectUser,
      submitPin,
      lockNow,
      signOut,
      can,
    }),
    [
      phase,
      user,
      pinRef,
      pendingUser,
      unlockSystem,
      selectUser,
      submitPin,
      lockNow,
      signOut,
      can,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      <IdleProvider
        timeoutMs={IDLE_TIMEOUT_MS}
        active={phase === "ready"}
        onIdle={() => setLocked(true)}
      >
        {children}
      </IdleProvider>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
