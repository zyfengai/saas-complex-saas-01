// Admin-only: manage users (passwords & PINs), lab settings.
import { useEffect, useState } from 'react';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { Modal, Field, Empty } from '../components/ui.jsx';

const ROLES = ['admin', 'subadmin', 'technician', 'doctor', 'worker'];

export default function Settings() {
  const { t } = useLang();
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [editing, setEditing] = useState(null); // user object or 'new'
  const [form, setForm] = useState({});
  const [settingsForm, setSettingsForm] = useState({ lab_name: '', lab_name_ar: '', usd_iqd_rate: '1480' });
  const [msg, setMsg] = useState('');

  const load = () => {
    api.get('/users').then(setUsers).catch(() => {});
    api.get('/meta').then((m) => {
      setMeta(m);
      setSettingsForm({ lab_name: m.lab_name, lab_name_ar: m.lab_name_ar, usd_iqd_rate: String(m.usd_iqd_rate) });
    }).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const openEdit = (u) => {
    setEditing(u || 'new');
    setForm(u ? { display_name: u.display_name, role: u.role, active: !!u.active, password: '', pin: '' }
              : { username: '', display_name: '', role: 'worker', password: '', pin: '' });
  };
  const saveUser = async () => {
    setMsg('');
    try {
      if (editing === 'new') await api.post('/users', form);
      else {
        const body = { display_name: form.display_name, role: form.role, active: form.active };
        if (form.password) body.password = form.password;
        if (form.pin) body.pin = form.pin;
        await api.put(`/users/${editing.id}`, body);
      }
      setEditing(null); load();
    } catch (e) { setMsg(e.message); }
  };
  const saveSettings = async () => {
    try { await api.put('/settings', settingsForm); setMsg('✓'); setTimeout(() => setMsg(''), 1500); }
    catch (e) { setMsg(e.message); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('settings')}</h1>

      <div className="card p-5 space-y-3">
        <h2 className="font-semibold text-sm">{t('labSettings')}</h2>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Lab name"><input className="input" value={settingsForm.lab_name} onChange={(e) => setSettingsForm({ ...settingsForm, lab_name: e.target.value })} /></Field>
          <Field label="اسم المختبر"><input className="input" dir="rtl" value={settingsForm.lab_name_ar} onChange={(e) => setSettingsForm({ ...settingsForm, lab_name_ar: e.target.value })} /></Field>
          <Field label={t('exchangeRate')}><input className="input num" type="number" value={settingsForm.usd_iqd_rate} onChange={(e) => setSettingsForm({ ...settingsForm, usd_iqd_rate: e.target.value })} /></Field>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn btn-primary" onClick={saveSettings}>{t('save')}</button>
          {msg && <span className="text-sm text-pine-700">{msg}</span>}
        </div>
      </div>

      <div className="card">
        <div className="px-5 py-3 border-b border-stone-200 flex items-center justify-between">
          <h2 className="font-semibold text-sm">{t('users')}</h2>
          <button className="btn btn-primary !py-1.5 text-xs" onClick={() => openEdit(null)}>+ {t('createUser')}</button>
        </div>
        <table className="w-full">
          <thead><tr><th className="th">{t('username')}</th><th className="th">{t('name')}</th><th className="th">{t('role')}</th><th className="th">{t('status')}</th><th className="th"></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="row-hover">
                <td className="td num">{u.username}</td>
                <td className="td font-medium">{u.display_name}</td>
                <td className="td capitalize text-sm">{u.role}</td>
                <td className="td">{u.active ? <span className="badge st-completed">{t('active')}</span> : <span className="badge st-pending">{t('inactive')}</span>}</td>
                <td className="td text-end"><button className="btn btn-ghost !py-1 !px-2 text-xs" onClick={() => openEdit(u)}>{t('edit')}</button></td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={5}><Empty /></td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('createUser') : t('edit')}>
        <div className="space-y-4">
          {editing === 'new' && (
            <Field label={t('username')}><input className="input" autoComplete="off" value={form.username || ''} onChange={(e) => setForm({ ...form, username: e.target.value })} /></Field>
          )}
          <Field label={t('name')}><input className="input" value={form.display_name || ''} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></Field>
          <Field label={t('role')}>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}
            </select>
          </Field>
          <Field label={editing === 'new' ? t('password') : t('newPassword')}>
            <input className="input" type="password" autoComplete="new-password" value={form.password || ''} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editing === 'new' ? '' : '••••••'} />
          </Field>
          <Field label={editing === 'new' ? t('pin') : t('newPin')}>
            <input className="input num" type="password" inputMode="numeric" autoComplete="off" data-lpignore="true" maxLength={8}
              value={form.pin || ''} onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })} placeholder="4-8 digits" />
          </Field>
          {editing !== 'new' && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              {t('active')}
            </label>
          )}
          {msg && <p className="text-debt text-sm">{msg}</p>}
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setEditing(null)}>{t('cancel')}</button>
            <button className="btn btn-primary" onClick={saveUser}>{t('save')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
