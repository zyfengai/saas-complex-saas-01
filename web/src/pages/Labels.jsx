// Label printing: tube / container / slide sizes, Code-128 barcode of the PMP ID.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import JsBarcode from 'jsbarcode';
import { api } from '../api';
import { useLang } from '../i18n/index.jsx';
import { Field } from '../components/ui.jsx';

const SIZES = {
  tube: { w: 50, h: 25, key: 'tube' },
  container: { w: 60, h: 35, key: 'container' },
  slide: { w: 70, h: 50, key: 'slide' } // 5x7 slide
};

function Barcode({ value, height = 28 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && value) {
      JsBarcode(ref.current, value, { format: 'CODE128', displayValue: false, height, margin: 0, width: 1.2 });
    }
  }, [value, height]);
  return <svg ref={ref} className="max-w-full" />;
}

export default function Labels() {
  const { t } = useLang();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [size, setSize] = useState('tube');
  const [copies, setCopies] = useState(1);
  const [collectionDate, setCollectionDate] = useState(new Date().toISOString().slice(0, 10));
  const [slideNo, setSlideNo] = useState('');

  useEffect(() => {
    const h = setTimeout(() => api.get(`/patients${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(setPatients).catch(() => {}), 200);
    return () => clearTimeout(h);
  }, [q]);

  useEffect(() => {
    const pid = params.get('patient');
    if (pid) api.get(`/patients/${pid}`).then(setSelected).catch(() => {});
  }, [params]);

  const dims = SIZES[size];
  const labelEls = useMemo(() => Array.from({ length: Math.max(1, Math.min(24, copies)) }), [copies]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold no-print">{t('printLabels')}</h1>

      <div className="grid lg:grid-cols-2 gap-4 no-print">
        <div className="card p-5 space-y-3">
          <Field label={t('selectPatient')}>
            <input className="input" placeholder={`${t('search')}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          <div className="border border-stone-200 rounded-md max-h-64 overflow-auto">
            {patients.map((p) => (
              <button key={p.id} className={`w-full text-start px-3 py-2 text-sm hover:bg-pine-50 ${selected?.id === p.id ? 'bg-pine-50' : ''}`}
                onClick={() => setSelected(p)}>
                <b>{p.first_name_en || p.first_name_ar} {p.last_name}</b>
                <span className="num text-xs text-stone-400 ms-2">{p.patient_uid}</span>
                <span className="text-xs text-stone-400 ms-2">{p.dob}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('labelSize')}>
              <select className="input" value={size} onChange={(e) => setSize(e.target.value)}>
                {Object.values(SIZES).map((s) => <option key={s.key} value={s.key}>{t(s.key)}</option>)}
              </select>
            </Field>
            <Field label={t('copies')}>
              <input className="input num" type="number" min="1" max="24" value={copies} onChange={(e) => setCopies(Number(e.target.value))} />
            </Field>
            <Field label={t('collectionDate')}>
              <input className="input" type="date" value={collectionDate} onChange={(e) => setCollectionDate(e.target.value)} />
            </Field>
            {size === 'slide' && (
              <Field label="Slide №">
                <input className="input num" value={slideNo} onChange={(e) => setSlideNo(e.target.value)} placeholder="S-001" />
              </Field>
            )}
          </div>
          <button className="btn btn-primary w-full justify-center" disabled={!selected} onClick={() => window.print()}>
            {t('print')}
          </button>
          <p className="text-xs text-stone-400">In the print dialog pick the label printer and match the paper size to the selected label. The layout is CSS-driven and can be customized per printer later.</p>
        </div>
      </div>

      {selected && (
        <div className="print-area label-sheet mt-4">
          {labelEls.map((_, i) => (
            <div key={i} className="lab-label" style={{ width: `${dims.w}mm`, height: `${dims.h}mm` }}>
              <div className="flex justify-between items-start gap-1">
                <div className="leading-tight">
                  <div className="font-bold" style={{ fontSize: size === 'tube' ? '7pt' : '9pt' }}>
                    {selected.first_name_en || selected.first_name_ar} {selected.last_name}
                  </div>
                  <div className="text-stone-600 num" style={{ fontSize: '6.5pt' }}>
                    DOB {selected.dob || '—'} · Coll {collectionDate}
                  </div>
                  {size === 'slide' && slideNo && <div className="num font-semibold" style={{ fontSize: '7pt' }}>Slide {slideNo}</div>}
                </div>
                <div className="num font-bold" style={{ fontSize: size === 'tube' ? '6.5pt' : '8pt' }}>{selected.patient_uid}</div>
              </div>
              <Barcode value={selected.patient_uid} height={size === 'tube' ? 16 : 24} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
