import { useEffect, useState } from 'react';
import { sampleCustomers } from './sampleCustomers';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

const FEATURE_LABELS = {
  tenure: 'Üyelik süresi',
  monthly_charges: 'Aylık ücret',
  total_charges: 'Toplam ödeme',
  gender: 'Cinsiyet',
  senior_citizen: '65 yaş üstü',
  partner: 'Eş / partner',
  dependents: 'Bakmakla yükümlü olduğu kişi',
  phone_service: 'Telefon hizmeti',
  multiple_lines: 'Çoklu hat',
  internet_service: 'İnternet hizmeti',
  online_security: 'Online güvenlik',
  online_backup: 'Online yedekleme',
  device_protection: 'Cihaz koruma',
  tech_support: 'Teknik destek',
  streaming_tv: 'TV yayını',
  streaming_movies: 'Film yayını',
  contract: 'Sözleşme',
  paperless_billing: 'E-fatura',
  payment_method: 'Ödeme yöntemi',
};

const VALUE_LABELS = {
  Yes: 'Var',
  No: 'Yok',
  Female: 'Kadın',
  Male: 'Erkek',
  'Fiber optic': 'Fiber',
  'No internet service': 'İnternet yok',
  'No phone service': 'Telefon yok',
  'Month-to-month': 'Aylık',
  'One year': '1 yıllık',
  'Two year': '2 yıllık',
  'Electronic check': 'Elektronik çek',
  'Mailed check': 'Posta çeki',
  'Bank transfer (automatic)': 'Otomatik havale',
  'Credit card (automatic)': 'Otomatik kredi kartı',
};

function formatValue(feature, value) {
  if (feature === 'tenure') return `${value} ay`;
  return VALUE_LABELS[value] ?? String(value);
}

export default function RiskExplainer() {
  const [customerId, setCustomerId] = useState(sampleCustomers[0].customer_id);
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState(null);

  // A response belongs to one request; anything else on screen means we are still loading.
  const requestKey = `${customerId}#${attempt}`;
  const current = response?.key === requestKey ? response : null;

  useEffect(() => {
    const controller = new AbortController();
    const customer = sampleCustomers.find((c) => c.customer_id === customerId);

    fetch(`${API_URL}/api/ai/predict-churn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customer),
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setResponse({ key: requestKey, data }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResponse({ key: requestKey, error: true });
      });

    return () => controller.abort();
  }, [customerId, requestKey]);

  const maxImpact = Math.max(...(current?.data?.risk_factors ?? []).map((f) => Math.abs(f.impact)), 0.001);

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Bu müşteri neden riskli?</h3>
          <p className="text-xs text-slate-500 mt-0.5">Örnek müşteriler, eğitilmiş modelin canlı tahmini</p>
        </div>
        <select
          aria-label="Örnek müşteri seç"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700"
        >
          {sampleCustomers.map((c) => (
            <option key={c.customer_id} value={c.customer_id}>{c.name}</option>
          ))}
        </select>
      </div>

      {!current && <p role="status" className="text-xs text-slate-500 py-6">Risk hesaplanıyor...</p>}

      {current?.error && (
        <div role="alert" className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <span>Tahmin alınamadı. Backend sunucusunun çalıştığından emin olun.</span>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="font-bold text-indigo-600 hover:underline shrink-0">Tekrar dene</button>
        </div>
      )}

      {current?.data && (
        <>
          <p className="text-sm text-slate-700 mb-4">
            <span className="text-2xl font-black text-slate-900">%{Math.round(current.data.churn_risk_probability)}</span>
            {' '}terk riski, <strong>{current.data.ai_insights.status}</strong>
          </p>
          <ul className="space-y-3">
            {current.data.risk_factors.map((factor) => {
              const increases = factor.effect === 'increases_risk';
              return (
                <li key={factor.feature} className="space-y-1.5">
                  <div className="flex justify-between gap-4 text-xs font-semibold text-slate-700">
                    <span>{FEATURE_LABELS[factor.feature] ?? factor.feature}: {formatValue(factor.feature, factor.value)}</span>
                    <span className={increases ? 'text-rose-600' : 'text-emerald-700'}>
                      {increases ? '↑ Riski artırıyor' : '↓ Riski azaltıyor'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${increases ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${(Math.abs(factor.impact) / maxImpact) * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] text-slate-500 mt-4">Çubuk uzunluğu, faktörün bu müşterinin skoruna göreli etkisidir (SHAP).</p>
        </>
      )}
    </div>
  );
}
