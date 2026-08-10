import { useEffect, useState } from 'react';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Money, Modal, Field, Empty, fmtUsd } from '../components/ui.jsx';

export default function Suppliers() {
  const { t } = useLang();
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [ledgerFor, setLedgerFor] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [payFor, setPayFor] = useState(null);
  const [payForm, setPayForm] = useState({ amount_usd: '', note: '' });
  const [newName, setNewName] = useState('');
  const canManage = ['admin', 'subadmin'].includes(user.role);

  const load = () => api.get('/suppliers').then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);

  const openLedger = async (s) => { setLedgerFor(s); setLedger(await api.get(`/suppliers/${s.id}/ledger`).catch(() => null)); };
  const recordPayment = async () => {
    try {
      await api.post(`/suppliers/${payFor.id}/payments`, payForm);
      setPayFor(null); setPayForm({ amount_usd: '', note: '' });
      load(); if (ledgerFor) openLedger(ledgerFor);
    } catch (e) { alert(e.message); }
  };
  const addSupplier = async () => {
    if (!newName.trim()) return;
    await api.post('/suppliers', { name: newName.trim() }).catch((e) => alert(e.message));
    setNewName(''); load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-semibold">{t('suppliers')}</h1>
        {canManage && (
          <div className="flex gap-2">
            <input className="input !w-56" placeholder={t('name')} value={newName} onChange={(e) => setNewName(e.target.value)} />
            <button className="btn btn-primary" onClick={addSupplier}>+ {t('add')}</button>
          </div>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead>
            <tr>
              <th className="th">{t('supplier')}</th><th className="th">{t('contact')}</th>
              <th className="th">{t('payable')}</th><th className="th">{t('paid')}</th>
              <th className="th">{t('balance')}</th><th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {(rows || []).map((s) => (
              <tr key={s.id} className="row-hover">
                <td className="td font-medium">{s.name}</td>
                <td className="td text-sm num">{s.contact || '—'}</td>
                <td className="td"><Money usd={s.payable_usd} /></td>
                <td className="td"><Money usd={s.paid_usd} /></td>
                <td className="td">{s.balance_usd > 0 ? <Money usd={s.balance_usd} red /> : <Money usd={0} />}</td>
                <td className="td text-end whitespace-nowrap">
                  <button className="btn btn-ghost !py-1 !px-2 text-xs" onClick={() => openLedger(s)}>{t('ledger')}</button>
                  <button className="btn btn-primary !py-1 !px-2 text-xs ms-1" onClick={() => { setPayFor(s); setPayForm({ amount_usd: s.balance_usd > 0 ? String(s.balance_usd) : '', note: '' }); }}>
                    {t('recordPayment')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <Empty />}
      </div>

      <Modal open={!!ledgerFor} onClose={() => setLedgerFor(null)} title={`${t('ledger')} — ${ledgerFor?.name || ''}`} wide>
        {ledger ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="card p-3"><div className="text-xs text-stone-500">{t('payable')}</div><div className="num font-bold">{fmtUsd(ledger.payable_usd)}</div></div>
              <div className="card p-3"><div className="text-xs text-stone-500">{t('paid')}</div><div className="num font-bold">{fmtUsd(ledger.paid_usd)}</div></div>
              <div className="card p-3"><div className="text-xs text-stone-500">{t('balance')}</div><div className={`num font-bold ${ledger.balance_usd > 0 ? 'balance-due' : 'text-pine-700'}`}>{fmtUsd(ledger.balance_usd)}</div></div>
            </div>
            <table className="w-full">
              <thead><tr><th className="th">{t('patients')}</th><th className="th">{t('testName')}</th><th className="th">{t('price')}</th><th className="th">{t('pmpPrice')}</th><th className="th">{t('date')}</th></tr></thead>
              <tbody>
                {ledger.entries.map((e) => (
                  <tr key={e.id} className="row-hover">
                    <td className="td text-sm">{e.first_name_en || e.first_name_ar} {e.last_name} <span className="num text-xs text-stone-400">{e.patient_uid}</span></td>
                    <td className="td text-sm">{e.test_name}</td>
                    <td className="td num">{fmtUsd(e.price_usd)}</td>
                    <td className="td num text-debt">{fmtUsd(e.pmp_price_usd)}</td>
                    <td className="td num text-xs text-stone-500">{(e.created_at || '').slice(0, 10)}</td>
                  </tr>
                ))}
                {ledger.entries.length === 0 && <tr><td colSpan={5} className="td text-center text-stone-400">{t('noResults')}</td></tr>}
              </tbody>
            </table>
            <h4 className="font-semibold text-sm">{t('recordPayment')}</h4>
            <table className="w-full">
              <tbody>
                {ledger.payments.map((pm) => (
                  <tr key={pm.id} className="row-hover">
                    <td className="td num text-sm">{pm.payment_date}</td>
                    <td className="td num">{fmtUsd(pm.amount_usd)}</td>
                    <td className="td text-sm text-stone-500">{pm.note}</td>
                    <td className="td text-xs text-stone-400">{pm.created_by}</td>
                  </tr>
                ))}
                {ledger.payments.length === 0 && <tr><td className="td text-center text-stone-400">{t('noResults')}</td></tr>}
              </tbody>
            </table>
          </div>
        ) : <Empty>{t('loading')}</Empty>}
      </Modal>

      <Modal open={!!payFor} onClose={() => setPayFor(null)} title={`${t('recordPayment')} — ${payFor?.name || ''}`}>
        <div className="space-y-4">
          <Field label={`${t('amount')} (USD)`}>
            <input className="input num" type="number" min="0" step="0.01" value={payForm.amount_usd}
              onChange={(e) => setPayForm({ ...payForm, amount_usd: e.target.value })} autoFocus />
          </Field>
          <Field label={t('notes')}>
            <input className="input" value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setPayFor(null)}>{t('cancel')}</button>
            <button className="btn btn-primary" onClick={recordPayment} disabled={!payForm.amount_usd}>{t('confirm')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
