import { getStatusBadge } from '../lib/utils';

export default function StatusPill({ status, label, className = '' }) {
  const display =
    label ||
    String(status || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (l) => l.toUpperCase());

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${getStatusBadge(
        status
      )} ${className}`}
    >
      {display}
    </span>
  );
}
