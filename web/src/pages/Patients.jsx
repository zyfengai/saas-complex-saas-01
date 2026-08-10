import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Money, Modal, Field, Empty } from '../components/ui.jsx';

export function PatientForm({ initial, onSaved, onClose }) {
  const { t } = useLang();
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({
    first_name_ar: '', first_name_en: '', last_name: '', mother_name: '', spouse_name: '',
    dob: '', visit_date: today, referring_doctor: '', phone: '', notes: '', family_of_id: null, ...initial
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // auto-translate Arabic name to English (debounced)
  useEffect(() => {
    if (!f.first_name_ar) return;
    const h = setTimeout(async () => {
      try {
        const res = await api.post('/translate', { name_ar: f.first_name_ar });
        if (res.name_en) setF((prev) => ({ ...prev, first_name_en: res.name_en }));
      } catch { /* keep manual entry */ }
    }, 400);
    return () => clearTimeout(h);
  }, [f.first_name_ar]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const saved = initial?.id
        ? await api.put(`/patients/${initial.id}`, f)
        : await api.post('/patients', f);
      onSaved(saved);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} autoComplete="off" className="grid grid-cols-2 gap-4">
      <Field label={t('firstNameAr')}><input className="input" dir="rtl" value={f.first_name_ar} onChange={set('first_name_ar')} required /></Field>
      <Field label={t('firstNameEn')}><input className="input" value={f.first_name_en} onChange={set('first_name_en')} placeholder="auto" /></Field>
      <Field label={t('lastName')}><input className="input" value={f.last_name} onChange={set('last_name')} /></Field>
      <Field label={t('motherName')}><input className="input" value={f.mother_name} onChange={set('mother_name')} /></Field>
      <Field label={t('spouseName')}><input className="input" value={f.spouse_name} onChange={set('spouse_name')} /></Field>
      <Field label={t('dob')}><input className="input" type="date" value={f.dob || ''} onChange={set('dob')} /></Field>
      <Field label={t('visitDate')}><input className="input" type="date" value={f.visit_date} onChange={set('visit_date')} required /></Field>
      <Field label={t('referringDoctor')}><input className="input" value={f.referring_doctor} onChange={set('referring_doctor')} /></Field>
      <Field label={t('phone')}><input className="input num" value={f.phone} onChange={set('phone')} /></Field>
      <Field label={t('notes')}><input className="input" value={f.notes || ''} onChange={set('notes')} /></Field>
      {error && <p className="col-span-2 text-debt text-sm">{error}</p>}
      <div className="col-span-2 flex justify-end gap-2 pt-2">
        <button type="button" className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn btn-primary" disabled={busy}>{t('save')}</button>
      </div>
    </form>
  );
}

export default function Patients() {
  const { t } = useLang();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const [showNew, setShowNew] = useState(params.get('new') === '1');
  const [editRow, setEditRow] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const canEdit = ['admin', 'subadmin', 'worker'].includes(user.role);
  const canDelete = ['admin', 'subadmin'].includes(user.role);

  const load = () => api.get(`/patients${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(setRows).catch(() => setRows([]));
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [q]);

  const closeNew = () => { setShowNew(false); params.delete('new'); setParams(params, { replace: true }); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-semibold">{t('patients')}</h1>
        <div className="flex gap-2">
          <input className="input !w-72" placeholder={`${t('search')}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          {canEdit && <button className="btn btn-primary" onClick={() => setShowNew(true)}>+ {t('newPatient')}</button>}
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr>
              <th className="th">PMP ID</th><th className="th">{t('name')}</th><th className="th">{t('visitDate')}</th>
              <th className="th">{t('referringDoctor')}</th><th className="th">{t('total')}</th>
              <th className="th">{t('paid')}</th><th className="th">{t('balance')}</th>
              <th className="th">{t('receipt')}</th><th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {(rows || []).map((p) => (
              <tr key={p.id} className="row-hover">
                <td className="td num text-xs">{p.patient_uid}</td>
                <td className="td">
                  <Link to={`/patients/${p.id}`} className="font-medium text-pine-700 hover:underline">
                    {p.first_name_en || p.first_name_ar} {p.last_name}
                  </Link>
                  <div className="text-xs text-stone-400">{p.first_name_ar}{p.family_size > 0 && ` · +${p.family_size} 👪`}</div>
                </td>
                <td className="td num text-sm">{p.visit_date}</td>
                <td className="td text-sm">{p.referring_doctor}</td>
                <td className="td"><Money usd={p.financials.due} /></td>
                <td className="td"><Money usd={p.financials.paid} /></td>
                <td className="td">{p.financials.balance > 0 ? <Money usd={p.financials.balance} red /> : <Money usd={0} />}</td>
                <td className="td num text-xs text-stone-500">{p.receipt_no || ''}</td>
                <td className="td text-end whitespace-nowrap">
                  {canEdit && <button className="btn btn-ghost !py-1 !px-2 text-xs" onClick={() => setEditRow(p)}>{t('edit')}</button>}
                  {canDelete && <button className="btn btn-danger !py-1 !px-2 text-xs ms-1" onClick={() => setConfirmDel(p)}>{t('delete')}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <Empty />}
        {!rows && <Empty>{t('loading')}</Empty>}
      </div>

      <Modal open={showNew} onClose={closeNew} title={t('newPatient')} wide>
        <PatientForm onSaved={(p) => { closeNew(); load(); window.location.href = `/patients/${p.id}`; }} onClose={closeNew} />
      </Modal>
      <Modal open={!!editRow} onClose={() => setEditRow(null)} title={t('edit')} wide>
        {editRow && <PatientForm initial={editRow} onSaved={() => { setEditRow(null); load(); }} onClose={() => setEditRow(null)} />}
      </Modal>
      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title={t('delete')}>
        {confirmDel && (
          <div className="space-y-4">
            <p className="text-sm">{confirmDel.patient_uid} — {confirmDel.first_name_en} {confirmDel.last_name}</p>
            <p className="text-xs text-stone-500">The file will be archived. Only the administrator can view or permanently remove deleted files.</p>
            <div className="flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setConfirmDel(null)}>{t('cancel')}</button>
              <button className="btn btn-danger" onClick={async () => {
                try { await api.del(`/patients/${confirmDel.id}`); setConfirmDel(null); load(); }
                catch (e) { alert(e.message); }
              }}>{t('confirm')}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
