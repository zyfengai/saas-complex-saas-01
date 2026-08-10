// Printable single-page A4 receipt, bilingual header, cancelled tests excluded (server-side).
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { fmtUsd } from '../components/ui.jsx';

export default function Receipt() {
  const { paymentId } = useParams();
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { api.get(`/payments/${paymentId}/receipt`).then(setR).catch((e) => setErr(e.message)); }, [paymentId]);

  if (err) return <div className="p-10 text-center text-debt">{err}</div>;
  if (!r) return <div className="p-10 text-center text-stone-400">…</div>;

  return (
    <div className="min-h-screen bg-stone-200 py-6">
      <div className="no-print flex justify-center gap-2 mb-4">
        <button className="btn btn-primary" onClick={() => window.print()}>Print / طباعة</button>
        <button className="btn btn-ghost" onClick={() => window.close()}>Close / إغلاق</button>
      </div>

      <div className="print-area receipt-page shadow-xl p-[12mm] text-[11pt]">
        {/* header */}
        <div className="flex justify-between items-start border-b-2 border-pine-800 pb-4">
          <div>
            <div className="text-xl font-bold text-pine-800">{r.lab_name}</div>
            <div className="text-lg text-pine-700" dir="rtl">{r.lab_name_ar}</div>
          </div>
          <div className="text-end">
            <div className="font-bold text-lg">PAYMENT RECEIPT · إيصال دفع</div>
            <div className="num text-sm mt-1">{r.receipt_no}</div>
            <div className="num text-sm">{r.payment_date}</div>
          </div>
        </div>

        {/* patient */}
        <div className="grid grid-cols-2 gap-x-8 mt-4 text-[10pt]">
          <div className="space-y-1">
            <div><span className="text-stone-500">Patient / المريض: </span><b>{r.patient.name_en}</b> {r.patient.name_ar && <span dir="rtl">· {r.patient.name_ar}</span>}</div>
            <div><span className="text-stone-500">PMP ID: </span><b className="num">{r.patient.uid}</b></div>
            <div><span className="text-stone-500">DOB / الميلاد: </span><span className="num">{r.patient.dob || '—'}</span></div>
          </div>
          <div className="space-y-1">
            <div><span className="text-stone-500">Visit / الزيارة: </span><span className="num">{r.patient.visit_date}</span></div>
            <div><span className="text-stone-500">Referring Dr. / الطبيب: </span>{r.patient.referring_doctor || '—'}</div>
            {r.family.length > 0 && (
              <div><span className="text-stone-500">Family / العائلة: </span>
                {r.family.map((f) => `${f.first_name_en || f.first_name_ar} ${f.last_name}`).join(', ')}
              </div>
            )}
          </div>
        </div>

        {/* tests */}
        <table className="w-full mt-5 text-[10pt]">
          <thead>
            <tr className="border-y border-stone-400">
              <th className="text-start py-1.5">Test / الفحص</th>
              <th className="text-end py-1.5 w-24">USD</th>
              <th className="text-end py-1.5 w-28">IQD</th>
            </tr>
          </thead>
          <tbody>
            {r.tests.map((tst, i) => (
              <tr key={i} className="border-b border-stone-200">
                <td className="py-1.5">{tst.name} <span className="text-stone-500" dir="rtl">{tst.name_ar}</span></td>
                <td className="py-1.5 text-end num">{fmtUsd(tst.price_usd)}</td>
                <td className="py-1.5 text-end num text-stone-500">{Math.round(tst.price_usd * r.rate).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* totals */}
        <div className="flex justify-end mt-4">
          <div className="w-64 space-y-1 text-[10pt]">
            <div className="flex justify-between"><span className="text-stone-500">Total / المجموع</span><b className="num">{fmtUsd(r.total_due_usd)}</b></div>
            <div className="flex justify-between"><span className="text-stone-500">Paid (total) / المدفوع</span><span className="num">{fmtUsd(r.total_paid_usd)}</span></div>
            <div className="flex justify-between border-t border-stone-400 pt-1">
              <span className="font-bold">This payment / هذه الدفعة</span><b className="num">{fmtUsd(r.amount_usd)}</b>
            </div>
            <div className="flex justify-between text-stone-500 text-[9pt]">
              <span></span><span className="num">{r.amount_iqd.toLocaleString()} IQD · {r.method}</span>
            </div>
            <div className={`flex justify-between pt-1 ${r.balance_usd > 0 ? 'text-debt font-bold' : 'text-pine-700 font-bold'}`}>
              <span>Balance / المتبقي</span><span className="num">{fmtUsd(r.balance_usd)} ({r.balance_iqd.toLocaleString()} IQD)</span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex justify-between text-[9pt] text-stone-500">
          <div>Cashier / الموظف: {r.cashier}</div>
          <div>Rate: 1 USD = {r.rate.toLocaleString()} IQD</div>
          <div>Thank you / شكراً لثقتكم</div>
        </div>
      </div>
    </div>
  );
}
