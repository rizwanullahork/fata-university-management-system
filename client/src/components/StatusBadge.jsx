export function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase();
  const styles = {
    pass: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    present: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    excellent: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    good: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    retake: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    late: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    average: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    fail: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    absent: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    probation: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${
        styles[s] || 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {status}
    </span>
  );
}
