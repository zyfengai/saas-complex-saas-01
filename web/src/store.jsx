// Auth + PIN freshness state. Server enforces the 2-minute window; the UI mirrors it.
import { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { api, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [pinSecondsLeft, setPinSecondsLeft] = useState(0);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [booted, setBooted] = useState(false);
  const timerRef = useRef(null);

  const refreshMe = useCallback(async () => {
    try {
      const me = await api.get('/auth/me');
      setUser(me.user);
      setPinSecondsLeft(me.pin_fresh_seconds ?? 0);
    } catch {
      setUser(null);
    } finally {
      setBooted(true);
    }
  }, []);

  useEffect(() => { if (getToken()) refreshMe(); else setBooted(true); }, [refreshMe]);

  // countdown for the PIN freshness window
  useEffect(() => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setPinSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  useEffect(() => {
    const onPin = () => setPinModalOpen(true);
    const onExpired = () => setUser(null);
    window.addEventListener('pin-required', onPin);
    window.addEventListener('session-expired', onExpired);
    return () => {
      window.removeEventListener('pin-required', onPin);
      window.removeEventListener('session-expired', onExpired);
    };
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await api.post('/auth/login', { username, password });
    setToken(res.token);
    setUser(res.user);
    setPinSecondsLeft(0);
    setPinModalOpen(true); // PIN step right after password
  }, []);

  const submitPin = useCallback(async (pin) => {
    await api.post('/auth/pin', { pin });
    setPinSecondsLeft(120);
    setPinModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch { /* session may already be gone */ }
    setToken(null);
    setUser(null);
    setPinSecondsLeft(0);
  }, []);

  return (
    <AuthContext.Provider value={{
      user, booted, login, logout, submitPin,
      pinSecondsLeft, pinFresh: pinSecondsLeft > 0,
      pinModalOpen, setPinModalOpen
    }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
