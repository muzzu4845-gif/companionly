import { FiCheckCircle, FiShield, FiStar } from 'react-icons/fi';

export function VerifiedBadge({ verified, status }) {
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <FiCheckCircle className="h-3 w-3" /> Verified
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
        <FiShield className="h-3 w-3" /> Pending review
      </span>
    );
  }
  return null;
}

export function StatusBadge({ status }) {
  const label = `${status || 'pending'}`;
  const cls = `status-${label.toLowerCase()}`;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${cls}`}>
      {label}
    </span>
  );
}

export function NewBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent-500/10 px-2.5 py-1 text-[11px] font-semibold text-accent-600">
      <FiStar className="h-3 w-3" /> New
    </span>
  );
}
