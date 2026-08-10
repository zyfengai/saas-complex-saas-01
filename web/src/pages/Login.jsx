import { useState } from 'react';
import { useAuth } from '../store.jsx';
import { useLang } from '../i18n/index.jsx';
import { PinModal } from '../components/ui.jsx';

export default function Login() {
  const { login, user } = useAuth();
  const { t, lang, setLang } = useLang();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await login(form.username, form.password); }
    catch { setError(lang === 'ar' ? 'بيانات الدخول غير صحيحة' : 'Invalid username or password'); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-pine-900">
      <PinModal />
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-pine-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">P</div>
          <h1 className="text-white text-xl font-semibold mt-4">{t('appName')}</h1>
          <p className="text-pine-100/60 text-sm mt-1">مختبر بايونير الطبي · Pioneer Medical Lab</p>
        </div>
        <form onSubmit={submit} autoComplete="off" className="card p-6 space-y-4 shadow-2xl">
          <div>
            <label className="label">{t('username')}</label>
            <input className="input" autoComplete="username" value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div>
            <label className="label">{t('password')}</label>
            <input className="input" type="password" autoComplete="current-password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          {error && <p className="text-debt text-sm">{error}</p>}
          <button className="btn btn-primary w-full justify-center" disabled={busy || !form.username || !form.password}>
            {t('login')}
          </button>
          <button type="button" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
            className="w-full text-center text-xs text-stone-400 hover:text-pine-700">
            {t('langToggle')}
          </button>
        </form>
        {user && <p className="text-center text-pine-100/70 text-sm mt-4">{t('pinPrompt')}…</p>}
      </div>
    </div>
  );
}
