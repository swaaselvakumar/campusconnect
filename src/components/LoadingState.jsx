import { Loader2 } from 'lucide-react';

export function PageLoader({ label = 'Loading CampusConnect...' }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-sky-100">
      <Loader2 className="h-7 w-7 animate-spin text-[#38BDF8]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D2E8F2] text-[#0284C7]">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="text-lg font-bold text-[#0B2233]">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-[#3B5F75]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
