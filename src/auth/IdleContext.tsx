import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { useIdleTimer } from "./useIdleTimer";

const IdleContext = createContext<number>(0);

/**
 * Kept separate from AuthContext so the once-per-tick countdown only re-renders
 * the components that actually display it, not the whole workspace.
 */
export function IdleProvider({
  timeoutMs,
  active,
  onIdle,
  children,
}: {
  timeoutMs: number;
  active: boolean;
  onIdle: () => void;
  children: ReactNode;
}) {
  const remaining = useIdleTimer(timeoutMs, active, onIdle);
  const value = useMemo(() => remaining, [remaining]);
  return <IdleContext.Provider value={value}>{children}</IdleContext.Provider>;
}

export function useIdleRemaining(): number {
  return useContext(IdleContext);
}
