// Shared display components.
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';

export const fmtUsd = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fmtIqd = (n) => `${Number(n || 0).toLocaleString('en-US')} IQD`;

export function Money({ usd, iqd, className = '', red = false }) {
  return (
    <span className={`num ${red ? 'balance-due' : ''} ${className}`}>
      {fmtUsd(usd)}
      {iqd !== undefined && <span className="text-xs text-stone-500 ms-1">/ {fmtIqd(iqd)}</span>}
    </span>
  );
}

export function StatusBadge({ status }) {
  const { t } = useLang();
  return (
    <span className={`badge st-${status}`}>
      <span className="dot" />{t(status)}
    </span>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={`relative card shadow-xl w-full ${wide ? 'max-w-3xl' : 'max-w-md'} max-h-[90vh] overflow-auto`}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-stone-200">
          <h3 className="font-semibold">{title}</h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700 text-xl leading-none" aria-label="close">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

// PIN pad: autocomplete fully disabled so browsers never offer to save it.
export function PinModal() {
  const { pinModalOpen, setPinModalOpen, submitPin } = useAuth();
  const { t } = useLang();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (pinModalOpen) { setPin(''); setError(''); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [pinModalOpen]);

  if (!pinModalOpen) return null;
  const submit = async (e) => {
    e?.preventDefault();
    setBusy(true); setError('');
    try { await submitPin(pin); } catch { setError('✕'); setPin(''); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-pine-900/60 backdrop-blur-sm" />
      <form onSubmit={submit} autoComplete="off" className="relative card w-full max-w-xs p-6 text-center shadow-2xl">
        <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-pine-50 flex items-center justify-center text-pine-700 text-lg">⌘</div>
        <h3 className="font-semibold mb-1">{t('pinPrompt')}</h3>
        <p className="text-xs text-stone-500 mb-4">{t('pinHint')}</p>
        <input
          ref={inputRef} type="password" inputMode="numeric" pattern="[0-9]*" maxLength={8}
          autoComplete="new-password" name="pin-no-autofill" data-lpignore="true" data-1p-ignore="true"
          className="input text-center text-2xl tracking-[.5em] num" value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
        />
        {error && <p className="text-debt text-sm mt-2">{t('pin')} ✕</p>}
        <button className="btn btn-primary w-full justify-center mt-4" disabled={busy || pin.length < 4}>
          {t('verify')}
        </button>
      </form>
    </div>
  );
}

export function Empty({ children }) {
  const { t } = useLang();
  return <div className="text-center text-stone-400 py-10 text-sm">{children || t('noResults')}</div>;
}
