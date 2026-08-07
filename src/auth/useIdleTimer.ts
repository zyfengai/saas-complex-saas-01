import { useEffect, useRef, useState } from "react";

const ACTIVITY_EVENTS: (keyof WindowEventMap)[] = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "touchstart",
  "focus",
];

/**
 * Counts down from `timeoutMs` and calls `onIdle` when it reaches zero.
 * Any real user activity restarts the countdown.
 */
export function useIdleTimer(
  timeoutMs: number,
  active: boolean,
  onIdle: () => void,
) {
  const [remaining, setRemaining] = useState(timeoutMs);
  const deadline = useRef(Date.now() + timeoutMs);
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (!active) {
      setRemaining(timeoutMs);
      return;
    }

    deadline.current = Date.now() + timeoutMs;
    setRemaining(timeoutMs);

    let lastBump = 0;
    const bump = () => {
      const now = Date.now();
      if (now - lastBump < 400) return;
      lastBump = now;
      deadline.current = now + timeoutMs;
    };

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, bump, { passive: true });
    }

    const tick = window.setInterval(() => {
      const left = deadline.current - Date.now();
      setRemaining(Math.max(0, left));
      if (left <= 0) onIdleRef.current();
    }, 250);

    return () => {
      for (const event of ACTIVITY_EVENTS)
        window.removeEventListener(event, bump);
      window.clearInterval(tick);
    };
  }, [timeoutMs, active]);

  return remaining;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
