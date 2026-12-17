import { statusOf } from '@/lib/status';

/** Status pill: icon + word + colour, so the status never relies on colour alone. */
export default function StatusBadge({ status, className = '' }) {
  const s = statusOf(status);
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${s.soft} ${className}`}>
      <Icon size={12} strokeWidth={2.5} aria-hidden="true" />
      {s.label}
    </span>
  );
}
