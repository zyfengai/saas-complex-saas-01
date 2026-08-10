import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Money, Modal, Field, StatusBadge, fmtUsd } from '../components/ui.jsx';
import { PatientForm } from './Patients.jsx';

function AddTestPanel({ patientId, onAdded }) {
  const { t } = useLang();
  const [q, setQ] = useState('');
  const [tests, setTests] = useState([]);
  const [sel, setSel] = useState(null);
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const h = setTimeout(() => api.get(`/tests${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(setTests).catch(() => {}), 200);
    return () => clearTimeout(h);
  }, [q]);

  const add = async () => {
    if (!sel) return;
    setError('');
    try {
      await api.post(`/patients/${patientId}/tests`, { test_id: sel.id, price_usd: price === '' ? undefined : Number(price) });
      setSel(null); setPrice(''); setQ('');
      onAdded();
    } catch (e) { setError(e.message); }
  };

  return (
    <div className="border-t border-stone-200 pt-3 mt-3">
      <div className="flex gap-2">
        <input className="input" placeholder={`${t('search')} ${t('testName')}…`} value={q}
          onChange={(e) => { setQ(e.target.value); setSel(null); }} />
      </div>
      {q && !sel && (
        <div className="mt-1 border border-stone-200 rounded-md max-h-44 overflow-auto bg-white">
          {tests.map((tst) => (
            <button key={tst.id} type="button"
              className="w-full text-start px-3 py-2 text-sm hover:bg-pine-50 flex justify-between gap-2"
              onClick={() => { setSel(tst); setQ(tst.name); setPrice(String(tst.price_usd)); }}>
              <span>{tst.name} <span className="text-stone-400">{tst.name_ar}</span></span>
              <span className="num text-xs text-stone-500">{tst.supplier_name || t('internal')} · ${tst.price_usd} / {tst.price_iqd.toLocaleString()} IQD</span>
            </button>
          ))}
        </div>
      )}
      {sel && (
        <div className="mt-2 flex items-end gap-2">
          <Field label={`${t('price')} (USD)`}>
            <input className="input num !w-32" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
          <button className="btn btn-primary" onClick={add}>{t('addTest')}</button>
          {error && <span className="text-debt text-sm">{error}</span>}
        </div>
      )}
    </div>
  );
}

export default function PatientDetail() {
  const { id } = useParams();
  const { t } = useLang();
  const { user } = useAuth();
  const [p, setP] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [showCancel, setShowCancel] = useState(null);
  const [showFamily, setShowFamily] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', currency: 'USD', method: 'cash' });
  const [cancelForm, setCancelForm] = useState({ reason: '', refund_usd: 0, credit_usd: 0 });
  const [payError, setPayError] = useState('');
  const canOperate = ['admin', 'subadmin', 'worker'].includes(user.role);

  const load = () => api.get(`/patients/${id}`).then(setP).catch(() => setP(null));
  useEffect(() => { load(); }, [id]);

  if (!p) return <div className="text-stone-400">{t('loading')}</div>;

  const recordPayment = async () => {
    setPayError('');
    try {
      await api.post(`/patients/${p.id}/payments`, payForm);
      setShowPay(false); setPayForm({ amount: '', currency: 'USD', method: 'cash' });
      load();
    } catch (e) { setPayError(e.message); }
  };

  const cancelTest = async () => {
    try {
      await api.post(`/patient-tests/${showCancel.id}/cancel`, cancelForm);
      setShowCancel(null); setCancelForm({ reason: '', refund_usd: 0, credit_usd: 0 });
      load();
    } catch (e) { alert(e.message); }
  };

  const phoneWa = (p.phone || '').replace(/[^\d]/g, '');
  const waText = encodeURIComponent(`Pioneer Medical Lab: your result (${p.patient_uid}) is ready and delivered. Thank you.`);
  const mailSubject = encodeURIComponent(`Pioneer Lab result ${p.patient_uid}`);
  const mailBody = encodeURIComponent(`Dear ${p.first_name_en || ''},\n\nYour laboratory result is ready.\n\nPioneer Medical Lab`);

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-semibold">{p.first_name_en} {p.last_name}</h1>
              <span className="text-xl text-stone-500" dir="rtl">{p.first_name_ar}</span>
              {p.result && <StatusBadge status={p.result.status} />}
            </div>
            <div className="num text-sm text-stone-500 mt-1">{p.patient_uid}</div>
            <div className="text-sm text-stone-500 mt-2 grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-1">
              <span>{t('dob')}: <b className="num">{p.dob || '—'}</b></span>
              <span>{t('visitDate')}: <b className="num">{p.visit_date}</b></span>
              <span>{t('referringDoctor')}: <b>{p.referring_doctor || '—'}</b></span>
              <span>{t('phone')}: <b className="num">{p.phone || '—'}</b></span>
              <span>{t('motherName')}: <b>{p.mother_name || '—'}</b></span>
              <span>{t('spouseName')}: <b>{p.spouse_name || '—'}</b></span>
            </div>
          </div>
          <div className="text-end space-y-1">
            <div className="text-xs text-stone-500">{t('balance')}</div>
            <div className={`text-2xl font-bold num ${p.financials.balance > 0 ? 'balance-due' : 'text-pine-700'}`}>
              {fmtUsd(p.financials.balance)}
            </div>
            <div className="text-xs text-stone-400 num">{p.financials_iqd.balance.toLocaleString()} IQD</div>
            <div className="flex gap-2 pt-2 justify-end flex-wrap">
              {canOperate && <button className="btn btn-ghost text-xs" onClick={() => setShowEdit(true)}>{t('edit')}</button>}
              <Link className="btn btn-ghost text-xs" to={`/labels?patient=${p.id}`}>{t('labels')}</Link>
              {canOperate && (
                <button className="btn btn-primary text-xs" onClick={() => { setPayForm((f) => ({ ...f, amount: p.financials.balance > 0 ? String(p.financials.balance) : '' })); setShowPay(true); }}>
                  {t('payNow')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* tests */}
        <div className="card p-5">
          <h2 className="font-semibold text-sm mb-3">{t('testsCatalog')}</h2>
          <table className="w-full">
            <thead><tr><th className="th">{t('testName')}</th><th className="th">{t('price')}</th><th className="th">{t('status')}</th><th className="th"></th></tr></thead>
            <tbody>
              {p.tests.map((pt) => (
                <tr key={pt.id} className={pt.status === 'cancelled' ? 'opacity-50' : 'row-hover'}>
                  <td className="td">
                    {pt.name} <span className="text-xs text-stone-400">{pt.name_ar}</span>
                    {pt.status === 'cancelled' && (
                      <div className="text-xs text-debt mt-0.5">
                        {t('cancelTest')}: {pt.cancel_reason} · {t('refund')} {fmtUsd(pt.refund_usd)}{pt.credit_usd > 0 && ` · ${t('credit')} ${fmtUsd(pt.credit_usd)}`}
                      </div>
                    )}
                  </td>
                  <td className="td num">{fmtUsd(pt.price_usd)}</td>
                  <td className="td">{pt.status === 'active' ? <span className="badge st-in_progress">{t('active')}</span> : <span className="badge st-pending">{t('cancel')}</span>}</td>
                  <td className="td text-end">
                    {pt.status === 'active' && canOperate && (
                      <button className="btn btn-danger !py-1 !px-2 text-xs" onClick={() => { setShowCancel(pt); setCancelForm({ reason: '', refund_usd: 0, credit_usd: 0 }); }}>
                        {t('cancelTest')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {p.tests.length === 0 && <tr><td className="td text-stone-400 text-sm" colSpan={4}>{t('noResults')}</td></tr>}
            </tbody>
          </table>
          {canOperate && <AddTestPanel patientId={p.id} onAdded={load} />}
        </div>

        {/* payments + family + result */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="font-semibold text-sm mb-3">{t('receipt')}s</h2>
            <table className="w-full">
              <thead><tr><th className="th">{t('receipt')}</th><th className="th">{t('date')}</th><th className="th">{t('amount')}</th><th className="th"></th></tr></thead>
              <tbody>
                {p.payments.map((pay) => (
                  <tr key={pay.id} className="row-hover">
                    <td className="td num text-xs">{pay.receipt_no}</td>
                    <td className="td num text-sm">{pay.payment_date}</td>
                    <td className="td num">{fmtUsd(pay.amount_usd)}</td>
                    <td className="td text-end whitespace-nowrap">
                      <Link to={`/receipt/${pay.id}`} target="_blank" className="btn btn-ghost !py-1 !px-2 text-xs">{t('viewReceipt')}</Link>
                      {['admin', 'subadmin'].includes(user.role) && (
                        <button className="btn btn-danger !py-1 !px-2 text-xs ms-1" onClick={async () => {
                          if (!confirm(`${t('voidPayment')} ${pay.receipt_no}?`)) return;
                          try { await api.del(`/payments/${pay.id}`); load(); } catch (e) { alert(e.message); }
                        }}>{t('voidPayment')}</button>
                      )}
                    </td>
                  </tr>
                ))}
                {p.payments.length === 0 && <tr><td className="td text-stone-400 text-sm" colSpan={4}>{t('noResults')}</td></tr>}
              </tbody>
            </table>
            <div className="text-xs text-stone-400 mt-2">{t('duplicatePayment')}</div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-sm">{t('familyMembers')}</h2>
              {canOperate && <button className="btn btn-ghost !py-1 !px-2 text-xs" onClick={() => setShowFamily(true)}>+ {t('addFamilyMember')}</button>}
            </div>
            {(p.family || []).length === 0 && <p className="text-sm text-stone-400">{t('noResults')}</p>}
            <ul className="space-y-1">
              {(p.family || []).map((f) => (
                <li key={f.id}>
                  <Link to={`/patients/${f.id}`} className="text-sm text-pine-700 hover:underline">
                    {f.first_name_en || f.first_name_ar} {f.last_name} <span className="num text-xs text-stone-400">{f.patient_uid}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="font-semibold text-sm mb-3">{t('results')}</h2>
            {p.result ? (
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-3">
                  <StatusBadge status={p.result.status} />
                  {p.result.file_url && <a className="text-pine-700 hover:underline" href={p.result.file_url} target="_blank" rel="noreferrer">{t('file')} ↗</a>}
                </div>
                {p.result.approved_by && <p className="text-xs text-stone-500">{t('approvedBy')}: {p.result.approved_by} · {p.result.approved_at}</p>}
                {p.result.status === 'delivered' && (
                  p.can_notify ? (
                    <div className="flex gap-2 pt-1">
                      {phoneWa && <a className="btn btn-primary !py-1.5 text-xs" href={`https://wa.me/${phoneWa}?text=${waText}`} target="_blank" rel="noreferrer">{t('sendWhatsApp')}</a>}
                      <a className="btn btn-ghost !py-1.5 text-xs" href={`mailto:?subject=${mailSubject}&body=${mailBody}`}>{t('sendEmail')}</a>
                    </div>
                  ) : (
                    <p className="text-xs balance-due pt-1">{t('notifyBlocked')}</p>
                  )
                )}
              </div>
            ) : <p className="text-sm text-stone-400">{t('noResults')}</p>}
          </div>
        </div>
      </div>

      {/* modals */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title={t('edit')} wide>
        <PatientForm initial={p} onSaved={() => { setShowEdit(false); load(); }} onClose={() => setShowEdit(false)} />
      </Modal>

      <Modal open={showPay} onClose={() => setShowPay(false)} title={t('payNow')}>
        <div className="space-y-4">
          <div className="flex gap-3">
            <Field label={t('amount')}>
              <input className="input num" type="number" min="0" step="0.01" value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} autoFocus />
            </Field>
            <Field label={t('currency')}>
              <select className="input" value={payForm.currency} onChange={(e) => setPayForm({ ...payForm, currency: e.target.value })}>
                <option>USD</option><option>IQD</option>
              </select>
            </Field>
            <Field label={t('method')}>
              <select className="input" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                <option value="cash">{t('cash')}</option><option value="card">{t('card')}</option><option value="transfer">{t('transfer')}</option>
              </select>
            </Field>
          </div>
          <p className="text-sm">{t('balance')}: <Money usd={p.financials.balance} iqd={p.financials_iqd.balance} red={p.financials.balance > 0} /></p>
          {payError && <p className="text-debt text-sm">{payError}</p>}
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setShowPay(false)}>{t('cancel')}</button>
            <button className="btn btn-primary" onClick={recordPayment} disabled={!payForm.amount}>{t('confirm')}</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!showCancel} onClose={() => setShowCancel(null)} title={t('cancelTest')}>
        {showCancel && (
          <div className="space-y-4">
            <p className="text-sm font-medium">{showCancel.name} — {fmtUsd(showCancel.price_usd)}</p>
            <Field label={t('cancelReason')}>
              <input className="input" value={cancelForm.reason} onChange={(e) => setCancelForm({ ...cancelForm, reason: e.target.value })} />
            </Field>
            <div className="flex gap-3">
              <Field label={`${t('refund')} (USD)`}>
                <input className="input num" type="number" min="0" max={showCancel.price_usd} step="0.01" value={cancelForm.refund_usd}
                  onChange={(e) => setCancelForm({ ...cancelForm, refund_usd: Number(e.target.value) })} />
              </Field>
              <Field label={`${t('credit')} (USD)`}>
                <input className="input num" type="number" min="0" max={showCancel.price_usd} step="0.01" value={cancelForm.credit_usd}
                  onChange={(e) => setCancelForm({ ...cancelForm, credit_usd: Number(e.target.value) })} />
              </Field>
            </div>
            <p className="text-xs text-stone-500">Cancelled tests are excluded from receipts and removed from supplier balances. Refund + credit ≤ test price; refund ≤ amount paid.</p>
            <div className="flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setShowCancel(null)}>{t('cancel')}</button>
              <button className="btn btn-danger" onClick={cancelTest} disabled={!cancelForm.reason}>{t('confirm')}</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={showFamily} onClose={() => setShowFamily(false)} title={t('addFamilyMember')} wide>
        <PatientForm initial={{ family_of_id: p.family_of_id || p.id, last_name: p.last_name, visit_date: p.visit_date, referring_doctor: p.referring_doctor }}
          onSaved={() => { setShowFamily(false); load(); }} onClose={() => setShowFamily(false)} />
      </Modal>
    </div>
  );
}
