// Admin-only: audit trail + deleted patient files (view / permanent delete).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { Empty } from '../components/ui.jsx';

export default function Audit() {
  const { t } = useLang();
  const [tab, setTab] = useState('deletions');
  const [log, setLog] = useState([]);
  const [deleted, setDeleted] = useState([]);

  const load = () => {
    api.get('/audit-log').then(setLog).catch(() => {});
    api.get('/patients?include_deleted=1').then(setDeleted).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const shown = tab === 'deletions' ? log.filter((l) => ['delete', 'hard_delete', 'cancel_test'].includes(l.action)) : log;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('audit')}</h1>
      <div className="flex gap-1">
        {[['deletions', t('deletionLog')], ['all', t('audit')], ['deletedFiles', t('deletedFiles')]].map(([k, label]) => (
          <button key={k} className={`btn ${tab === k ? 'btn-primary' : 'btn-ghost'} !py-1.5 text-xs`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      {tab !== 'deletedFiles' ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead><tr><th className="th">{t('time')}</th><th className="th">{t('actor')}</th><th className="th">{t('type')}</th><th className="th">{t('object')}</th><th className="th">{t('detail')}</th></tr></thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id} className="row-hover">
                  <td className="td num text-xs text-stone-500 whitespace-nowrap">{l.created_at}</td>
                  <td className="td text-sm font-medium">{l.actor_name} <span className="text-xs text-stone-400">({l.actor_role})</span></td>
                  <td className="td"><span className={`badge ${l.action.includes('delete') ? 'st-pending' : l.action === 'cancel_test' ? 'st-delivered' : 'st-in_progress'}`}>{l.action}</span></td>
                  <td className="td text-sm">{l.object_type} #{l.object_id}</td>
                  <td className="td text-sm text-stone-500">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <Empty />}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead><tr><th className="th">PMP ID</th><th className="th">{t('name')}</th><th className="th">{t('deletedBy')}</th><th className="th">{t('deletedAt')}</th><th className="th"></th></tr></thead>
            <tbody>
              {deleted.map((p) => (
                <tr key={p.id} className="row-hover">
                  <td className="td num text-xs">{p.patient_uid}</td>
                  <td className="td">
                    <Link to={`/patients/${p.id}`} className="text-pine-700 hover:underline">{p.first_name_en || p.first_name_ar} {p.last_name}</Link>
                  </td>
                  <td className="td text-sm">{p.deleted_by}</td>
                  <td className="td num text-xs text-stone-500">{p.deleted_at}</td>
                  <td className="td text-end">
                    <button className="btn btn-danger !py-1 !px-2 text-xs" onClick={async () => {
                      if (!confirm(`${t('hardDelete')} ${p.patient_uid}? This cannot be undone.`)) return;
                      await api.del(`/patients/${p.id}/hard`); load();
                    }}>{t('hardDelete')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {deleted.length === 0 && <Empty />}
        </div>
      )}
    </div>
  );
}
