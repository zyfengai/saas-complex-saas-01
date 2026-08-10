import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Money, Modal, Field, StatusBadge, Empty } from '../components/ui.jsx';

const STATUSES = ['pending', 'in_progress', 'completed', 'delivered'];

export default function Results() {
  const { t } = useLang();
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('');
  const [historyFor, setHistoryFor] = useState(null);
  const [history, setHistory] = useState([]);
  const [uploadFor, setUploadFor] = useState(null);
  const [valuesText, setValuesText] = useState('');
  const fileRef = useRef(null);

  const load = () => api.get(`/results${filter ? `?status=${filter}` : ''}`).then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, [filter]);

  const canUpload = ['technician', 'admin', 'subadmin'].includes(user.role);
  const canApprove = ['doctor', 'admin'].includes(user.role);
  const canDeliver = ['admin', 'subadmin', 'worker'].includes(user.role);

  const doUpload = async () => {
    const fd = new FormData();
    if (fileRef.current?.files[0]) fd.append('file', fileRef.current.files[0]);
    if (valuesText) fd.append('values_text', valuesText);
    try { await api.upload(`/results/${uploadFor.patient_id}/upload`, fd); setUploadFor(null); setValuesText(''); load(); }
    catch (e) { alert(e.message); }
  };
  const act = async (path) => { try { await api.post(path); load(); } catch (e) { alert(e.message); } };
  const openHistory = async (r) => {
    setHistoryFor(r);
    setHistory(await api.get(`/results/${r.id}/history`).catch(() => []));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-semibold">{t('results')}</h1>
        <div className="flex gap-1">
          <button className={`btn ${!filter ? 'btn-primary' : 'btn-ghost'} !py-1.5 text-xs`} onClick={() => setFilter('')}>{t('status')}: ✳</button>
          {STATUSES.map((s) => (
            <button key={s} className={`btn ${filter === s ? 'btn-primary' : 'btn-ghost'} !py-1.5 text-xs`} onClick={() => setFilter(s)}>
              {t(s)}
            </button>
          ))}
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr>
              <th className="th">PMP ID</th><th className="th">{t('name')}</th><th className="th">{t('visitDate')}</th>
              <th className="th">{t('status')}</th><th className="th">{t('balance')}</th><th className="th">{t('file')}</th><th className="th">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {(rows || []).map((r) => (
              <tr key={r.id} className="row-hover">
                <td className="td num text-xs">{r.patient_uid}</td>
                <td className="td">
                  <Link to={`/patients/${r.patient_id}`} className="font-medium text-pine-700 hover:underline">
                    {r.first_name_en || r.first_name_ar} {r.last_name}
                  </Link>
                </td>
                <td className="td num text-sm">{r.visit_date}</td>
                <td className="td"><StatusBadge status={r.status} /></td>
                <td className="td">{r.financials.balance > 0 ? <Money usd={r.financials.balance} red /> : <span className="num text-pine-700 font-semibold">$0.00</span>}</td>
                <td className="td">
                  {r.file_url ? <a href={r.file_url} target="_blank" rel="noreferrer" className="text-pine-700 text-sm hover:underline">↗</a> : '—'}
                </td>
                <td className="td text-end whitespace-nowrap space-x-1">
                  {canUpload && (r.status === 'pending' || r.status === 'in_progress') && (
                    <button className="btn btn-ghost !py-1 !px-2 text-xs" onClick={() => { setUploadFor(r); setValuesText(r.values_text || ''); }}>
                      {t('uploadResult')}
                    </button>
                  )}
                  {canApprove && r.status === 'in_progress' && (
                    <button className="btn btn-primary !py-1 !px-2 text-xs" onClick={() => act(`/results/${r.id}/approve`)}>{t('approve')}</button>
                  )}
                  {canDeliver && r.status === 'completed' && (
                    <button className="btn btn-primary !py-1 !px-2 text-xs" onClick={() => act(`/results/${r.id}/deliver`)}>{t('deliver')}</button>
                  )}
                  <button className="btn btn-ghost !py-1 !px-2 text-xs" onClick={() => openHistory(r)}>{t('history')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <Empty />}
      </div>

      <Modal open={!!uploadFor} onClose={() => setUploadFor(null)} title={t('uploadResult')} wide>
        {uploadFor && (
          <div className="space-y-4">
            <p className="text-sm text-stone-500">{uploadFor.patient_uid} — {uploadFor.first_name_en} {uploadFor.last_name}</p>
            <Field label={t('resultValues')}>
              <textarea className="input" rows={5} value={valuesText} onChange={(e) => setValuesText(e.target.value)}
                placeholder={'WBC: 7.2\nHGB: 13.5\n…'} />
            </Field>
            <Field label={`${t('file')} (Word / PDF)`}>
              <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" className="input" />
            </Field>
            <div className="flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setUploadFor(null)}>{t('cancel')}</button>
              <button className="btn btn-primary" onClick={doUpload}>{t('save')}</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!historyFor} onClose={() => setHistoryFor(null)} title={t('history')}>
        <ul className="space-y-3">
          {history.map((h) => (
            <li key={h.id} className="text-sm border-s-2 border-pine-600 ps-3">
              <div className="font-medium">{h.action} — {h.editor_name} <span className="text-xs text-stone-400">({h.editor_role})</span></div>
              <div className="text-xs text-stone-500 num">{h.created_at}</div>
              {h.detail && <div className="text-xs text-stone-500">{h.detail}</div>}
            </li>
          ))}
          {history.length === 0 && <li className="text-sm text-stone-400">{t('noResults')}</li>}
        </ul>
      </Modal>
    </div>
  );
}
