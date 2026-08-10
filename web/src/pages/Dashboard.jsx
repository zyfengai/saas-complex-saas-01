import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Money, StatusBadge } from '../components/ui.jsx';

export default function Dashboard() {
  const { t } = useLang();
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [results, setResults] = useState([]);

  useEffect(() => {
    api.get('/patients').then(setPatients).catch(() => {});
    api.get('/results').then(setResults).catch(() => {});
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const todayVisits = patients.filter((p) => p.visit_date === today);
  const openBalances = patients.filter((p) => p.financials.balance > 0);
  const pending = results.filter((r) => r.status === 'pending' || r.status === 'in_progress');
  const ready = results.filter((r) => r.status === 'completed');

  const cards = [
    { label: t('dashboardToday'), value: todayVisits.length, to: '/patients' },
    { label: t('openBalances'), value: openBalances.length, to: '/patients', warn: openBalances.length > 0 },
    { label: t('pendingResults'), value: pending.length, to: '/results' },
    { label: t('readyToDeliver'), value: ready.length, to: '/results' }
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t('dashboard')}</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="card p-5 hover:border-pine-600 transition">
            <div className={`text-3xl font-bold num ${c.warn ? 'text-debt' : 'text-pine-700'}`}>{c.value}</div>
            <div className="text-sm text-stone-500 mt-1">{c.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card">
          <div className="px-5 py-3 border-b border-stone-200 font-semibold text-sm">{t('dashboardToday')}</div>
          <table className="w-full">
            <tbody>
              {todayVisits.slice(0, 8).map((p) => (
                <tr key={p.id} className="row-hover">
                  <td className="td">
                    <Link to={`/patients/${p.id}`} className="font-medium text-pine-700 hover:underline">
                      {p.first_name_en || p.first_name_ar} {p.last_name}
                    </Link>
                    <span className="text-stone-400 text-xs ms-2">{p.first_name_ar}</span>
                  </td>
                  <td className="td num text-xs text-stone-500">{p.patient_uid}</td>
                  <td className="td text-end">
                    {p.financials.balance > 0
                      ? <Money usd={p.financials.balance} red />
                      : <span className="text-pine-600 text-sm font-semibold">✓</span>}
                  </td>
                </tr>
              ))}
              {todayVisits.length === 0 && <tr><td className="td text-center text-stone-400 py-8">{t('noResults')}</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="px-5 py-3 border-b border-stone-200 font-semibold text-sm">{t('results')}</div>
          <table className="w-full">
            <tbody>
              {results.slice(0, 8).map((r) => (
                <tr key={r.id} className="row-hover">
                  <td className="td">
                    <Link to={`/patients/${r.patient_id}`} className="font-medium text-pine-700 hover:underline">
                      {r.first_name_en || r.first_name_ar} {r.last_name}
                    </Link>
                  </td>
                  <td className="td num text-xs text-stone-500">{r.patient_uid}</td>
                  <td className="td text-end"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
              {results.length === 0 && <tr><td className="td text-center text-stone-400 py-8">{t('noResults')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {(user.role === 'admin' || user.role === 'worker') && (
        <div className="card p-5">
          <div className="font-semibold text-sm mb-3">{t('quickActions')}</div>
          <div className="flex flex-wrap gap-2">
            <Link to="/patients?new=1" className="btn btn-primary">{t('newPatient')}</Link>
            <Link to="/labels" className="btn btn-ghost">{t('printLabels')}</Link>
            <Link to="/results" className="btn btn-ghost">{t('results')}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
