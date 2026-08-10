import { useEffect, useState } from 'react';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Modal, Field, Empty } from '../components/ui.jsx';

const emptyForm = { name: '', name_ar: '', supplier_id: '', price_usd: '', pmp_price_usd: '', expected_days: 1, is_internal: true };

export default function TestsCatalog() {
  const { t } = useLang();
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | test
  const [form, setForm] = useState(emptyForm);
  const canManage = ['admin', 'subadmin'].includes(user.role);

  const load = () => {
    api.get(`/tests${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(setRows).catch(() => setRows([]));
    api.get('/suppliers').then(setSuppliers).catch(() => {});
  };
  useEffect(() => { const h = setTimeout(load, 200); return () => clearTimeout(h); }, [q]);

  const openEdit = (tst) => {
    setEditing(tst || 'new');
    setForm(tst ? { ...tst, supplier_id: tst.supplier_id || '', is_internal: !!tst.is_internal } : emptyForm);
  };
  const save = async () => {
    const body = { ...form, supplier_id: form.is_internal ? null : form.supplier_id || null };
    try {
      if (editing === 'new') await api.post('/tests', body);
      else await api.put(`/tests/${editing.id}`, body);
      setEditing(null); load();
    } catch (e) { alert(e.message); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-semibold">{t('testsCatalog')}</h1>
        <div className="flex gap-2">
          <input className="input !w-72" placeholder={`${t('search')}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          {canManage && <button className="btn btn-primary" onClick={() => openEdit(null)}>+ {t('add')}</button>}
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead>
            <tr>
              <th className="th">{t('testName')}</th><th className="th">{t('provider')}</th>
              <th className="th">{t('catalogPrice')}</th><th className="th">{t('pmpPrice')}</th>
              <th className="th">{t('expectedDays')}</th><th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {(rows || []).map((tst) => (
              <tr key={tst.id} className="row-hover">
                <td className="td font-medium">{tst.name} <span className="text-xs text-stone-400">{tst.name_ar}</span></td>
                <td className="td text-sm">
                  {tst.is_internal
                    ? <span className="badge st-completed">{t('internal')}</span>
                    : <span className="badge st-delivered">{tst.supplier_name || t('external')}</span>}
                </td>
                <td className="td num">${tst.price_usd} <span className="text-xs text-stone-400">/ {tst.price_iqd.toLocaleString()} IQD</span></td>
                <td className="td num text-stone-500">${tst.pmp_price_usd}</td>
                <td className="td num">{tst.expected_days}d</td>
                <td className="td text-end whitespace-nowrap">
                  {canManage && <>
                    <button className="btn btn-ghost !py-1 !px-2 text-xs" onClick={() => openEdit(tst)}>{t('edit')}</button>
                    <button className="btn btn-danger !py-1 !px-2 text-xs ms-1" onClick={async () => {
                      if (!confirm(`${t('delete')} ${tst.name}?`)) return;
                      await api.del(`/tests/${tst.id}`); load();
                    }}>{t('delete')}</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <Empty />}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('add') : t('edit')} wide>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('testName')}><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="الاسم (عربي)"><input className="input" dir="rtl" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} /></Field>
          <Field label={t('type')}>
            <select className="input" value={form.is_internal ? 'in' : 'out'}
              onChange={(e) => setForm({ ...form, is_internal: e.target.value === 'in' })}>
              <option value="in">{t('internal')}</option><option value="out">{t('external')}</option>
            </select>
          </Field>
          {!form.is_internal && (
            <Field label={t('supplier')}>
              <select className="input" value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
                <option value="">—</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          )}
          <Field label={`${t('catalogPrice')} (USD)`}><input className="input num" type="number" min="0" step="0.01" value={form.price_usd} onChange={(e) => setForm({ ...form, price_usd: e.target.value })} /></Field>
          {!form.is_internal && (
            <Field label={`${t('pmpPrice')} (USD)`}><input className="input num" type="number" min="0" step="0.01" value={form.pmp_price_usd} onChange={(e) => setForm({ ...form, pmp_price_usd: e.target.value })} /></Field>
          )}
          <Field label={t('expectedDays')}><input className="input num" type="number" min="0" value={form.expected_days} onChange={(e) => setForm({ ...form, expected_days: e.target.value })} /></Field>
          <div className="col-span-2 flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setEditing(null)}>{t('cancel')}</button>
            <button className="btn btn-primary" onClick={save} disabled={!form.name}>{t('save')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
