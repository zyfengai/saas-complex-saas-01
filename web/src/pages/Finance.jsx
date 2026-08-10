import { useEffect, useState } from 'react';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Money, Modal, Field, Empty, fmtUsd } from '../components/ui.jsx';

export default function Finance() {
  const { t } = useLang();
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [report, setReport] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [showExpense, setShowExpense] = useState(false);
  const [expForm, setExpForm] = useState({ type: '', amount_usd: '', expense_date: new Date().toISOString().slice(0, 10), note: '' });

  const load = () => {
    api.get(`/finance/report?year=${year}`).then(setReport).catch(() => {});
    api.get('/expenses').then(setExpenses).catch(() => {});
  };
  useEffect(() => { load(); }, [year]);

  const addExpense = async () => {
    try { await api.post('/expenses', expForm); setShowExpense(false); setExpForm({ ...expForm, type: '', amount_usd: '' }); load(); }
    catch (e) { alert(e.message); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-semibold">{t('finance')}</h1>
        <div className="flex gap-2 items-center">
          <select className="input !w-28" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[0, 1, 2].map((d) => { const y = new Date().getFullYear() - d; return <option key={y} value={y}>{y}</option>; })}
          </select>
          <button className="btn btn-ghost" onClick={() => setShowExpense(true)}>+ {t('expenses')}</button>
        </div>
      </div>

      {report?.restricted && <div className="card p-3 text-sm text-amber-brand bg-amber-50 border-amber-200">{t('restrictedFinance')}</div>}

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card p-5">
              <div className="text-xs text-stone-500">{t('annualRevenue')}</div>
              <div className="text-2xl font-bold num text-pine-700 mt-1">{fmtUsd(report.annual_revenue_usd)}</div>
              <div className="text-xs text-stone-400 num">{report.annual_revenue_iqd.toLocaleString()} IQD</div>
            </div>
            {!report.restricted && (
              <>
                <div className="card p-5">
                  <div className="text-xs text-stone-500">{t('profit')}</div>
                  <div className={`text-2xl font-bold num mt-1 ${report.profit_usd >= 0 ? 'text-pine-700' : 'balance-due'}`}>{fmtUsd(report.profit_usd)}</div>
                  <div className="text-xs text-stone-400 num">{report.profit_iqd.toLocaleString()} IQD</div>
                </div>
                <div className="card p-5">
                  <div className="text-xs text-stone-500">{t('suppliers')}</div>
                  <div className="text-2xl font-bold num mt-1">{fmtUsd(report.supplier_cost_usd)}</div>
                </div>
                <div className="card p-5">
                  <div className="text-xs text-stone-500">{t('expenses')}</div>
                  <div className="text-2xl font-bold num mt-1">{fmtUsd(report.expenses_usd)}</div>
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div className="px-5 py-3 border-b border-stone-200 font-semibold text-sm">{t('monthlyRevenue')} — {year}</div>
            <table className="w-full">
              <thead><tr><th className="th">{t('month')}</th><th className="th">{t('revenue')}</th><th className="th">IQD</th><th className="th">{t('receipt')}s</th></tr></thead>
              <tbody>
                {report.monthly.map((m) => (
                  <tr key={m.month} className="row-hover">
                    <td className="td num">{m.month}</td>
                    <td className="td num font-semibold">{fmtUsd(m.revenue_usd)}</td>
                    <td className="td num text-stone-500">{m.revenue_iqd.toLocaleString()}</td>
                    <td className="td num">{m.payments}</td>
                  </tr>
                ))}
                {report.monthly.length === 0 && <tr><td colSpan={4} className="td text-center text-stone-400">{t('noResults')}</td></tr>}
              </tbody>
            </table>
          </div>

          {!report.restricted && (
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="card">
                <div className="px-5 py-3 border-b border-stone-200 font-semibold text-sm">{t('supplierDebts')}</div>
                <table className="w-full">
                  <tbody>
                    {report.supplier_debts.map((s) => (
                      <tr key={s.id} className="row-hover">
                        <td className="td">{s.name}</td>
                        <td className="td num">{fmtUsd(s.payable_usd)}</td>
                        <td className="td num text-pine-700">{fmtUsd(s.paid_usd)}</td>
                        <td className="td text-end">{s.balance_usd > 0 ? <Money usd={s.balance_usd} red /> : <span className="text-pine-700 font-semibold">✓</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card">
                <div className="px-5 py-3 border-b border-stone-200 font-semibold text-sm">{t('patientDebts')}</div>
                <table className="w-full">
                  <tbody>
                    {report.patient_debts.map((d) => (
                      <tr key={d.patient_uid} className="row-hover">
                        <td className="td">{d.first_name_en || d.first_name_ar} {d.last_name} <span className="num text-xs text-stone-400">{d.patient_uid}</span></td>
                        <td className="td text-end"><Money usd={d.balance} red /></td>
                      </tr>
                    ))}
                    {report.patient_debts.length === 0 && <tr><td className="td text-center text-stone-400" colSpan={2}>{t('noResults')}</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <div className="card">
        <div className="px-5 py-3 border-b border-stone-200 font-semibold text-sm">{t('expenses')}</div>
        <table className="w-full">
          <thead><tr><th className="th">{t('date')}</th><th className="th">{t('type')}</th><th className="th">{t('amount')}</th><th className="th">{t('notes')}</th><th className="th"></th></tr></thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id} className="row-hover">
                <td className="td num text-sm">{e.expense_date}</td>
                <td className="td">{e.type}</td>
                <td className="td num">{fmtUsd(e.amount_usd)}</td>
                <td className="td text-sm text-stone-500">{e.note}</td>
                <td className="td text-end">
                  {user.role === 'admin' && (
                    <button className="btn btn-danger !py-1 !px-2 text-xs" onClick={async () => { await api.del(`/expenses/${e.id}`); load(); }}>{t('delete')}</button>
                  )}
                </td>
              </tr>
            ))}
            {expenses.length === 0 && <tr><td colSpan={5} className="td text-center text-stone-400">{t('noResults')}</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={showExpense} onClose={() => setShowExpense(false)} title={`+ ${t('expenses')}`}>
        <div className="space-y-4">
          <Field label={t('expenseType')}><input className="input" value={expForm.type} onChange={(e) => setExpForm({ ...expForm, type: e.target.value })} /></Field>
          <div className="flex gap-3">
            <Field label={`${t('amount')} (USD)`}><input className="input num" type="number" min="0" step="0.01" value={expForm.amount_usd} onChange={(e) => setExpForm({ ...expForm, amount_usd: e.target.value })} /></Field>
            <Field label={t('date')}><input className="input" type="date" value={expForm.expense_date} onChange={(e) => setExpForm({ ...expForm, expense_date: e.target.value })} /></Field>
          </div>
          <Field label={t('notes')}><input className="input" value={expForm.note} onChange={(e) => setExpForm({ ...expForm, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setShowExpense(false)}>{t('cancel')}</button>
            <button className="btn btn-primary" onClick={addExpense} disabled={!expForm.type || !expForm.amount_usd}>{t('save')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
