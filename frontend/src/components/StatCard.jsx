import { FiTrendingUp } from 'react-icons/fi';

export default function StatCard({ icon: Icon = FiTrendingUp, label, value, hint, tone = 'brand' }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    pink: 'bg-accent-500/10 text-accent-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    navy: 'bg-navy-800/5 text-navy-700',
    rose: 'bg-rose-50 text-rose-600',
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase leading-snug tracking-wide text-navy-500">{label}</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-navy-800 sm:text-3xl">{value ?? '—'}</p>
          {hint && <p className="mt-1 text-[11px] leading-snug text-navy-500">{hint}</p>}
        </div>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${tones[tone] || tones.brand}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}
