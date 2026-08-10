import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { useAuth } from '../store.jsx';
import { Empty } from '../components/ui.jsx';

export default function Templates() {
  const { t } = useLang();
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const fileRef = useRef(null);
  const [name, setName] = useState('');
  const canDelete = ['admin', 'subadmin'].includes(user.role);

  const load = () => api.get('/templates').then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);

  const upload = async () => {
    const file = fileRef.current?.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    if (name) fd.append('name', name);
    try { await api.upload('/templates', fd); setName(''); fileRef.current.value = ''; load(); }
    catch (e) { alert(e.message); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('templates')}</h1>
      <div className="card p-5 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-48">
          <label className="label">{t('name')}</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="CBC report template" />
        </div>
        <div>
          <label className="label">{t('file')}</label>
          <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="input" />
        </div>
        <button className="btn btn-primary" onClick={upload}>{t('uploadTemplate')}</button>
      </div>

      <div className="card">
        <table className="w-full">
          <thead><tr><th className="th">{t('name')}</th><th className="th">{t('uploadedBy')}</th><th className="th">{t('date')}</th><th className="th"></th></tr></thead>
          <tbody>
            {(rows || []).map((tpl) => (
              <tr key={tpl.id} className="row-hover">
                <td className="td font-medium"><a className="text-pine-700 hover:underline" href={tpl.file_url} target="_blank" rel="noreferrer">{tpl.name} ↗</a></td>
                <td className="td text-sm">{tpl.uploaded_by}</td>
                <td className="td num text-xs text-stone-500">{tpl.created_at}</td>
                <td className="td text-end">
                  {canDelete && (
                    <button className="btn btn-danger !py-1 !px-2 text-xs" onClick={async () => { await api.del(`/templates/${tpl.id}`); load(); }}>{t('delete')}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows && rows.length === 0 && <Empty />}
      </div>
    </div>
  );
}
