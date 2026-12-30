export const BANNER_THEMES = {
  indigo: {
    gradient: 'from-[#0B1F3A] via-[#13325B] to-blue-700',
    badge: 'bg-blue-50 text-blue-700 border-blue-100',
    softBg: 'bg-blue-50',
  },
  violet: {
    gradient: 'from-[#0F2744] via-[#1D4073] to-blue-600',
    badge: 'bg-blue-50 text-blue-700 border-blue-100',
    softBg: 'bg-blue-50',
  },
  sky: {
    gradient: 'from-[#0B1F3A] via-sky-700 to-blue-500',
    badge: 'bg-sky-50 text-sky-700 border-sky-100',
    softBg: 'bg-sky-50',
  },
  emerald: {
    gradient: 'from-[#0B1F3A] via-slate-800 to-teal-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    softBg: 'bg-emerald-50',
  },
  amber: {
    gradient: 'from-[#0B1F3A] via-[#1E3A5F] to-blue-600',
    badge: 'bg-amber-50 text-amber-800 border-amber-100',
    softBg: 'bg-amber-50',
  },
  rose: {
    gradient: 'from-[#0B1F3A] via-[#1E293B] to-blue-700',
    badge: 'bg-rose-50 text-rose-700 border-rose-100',
    softBg: 'bg-rose-50',
  },
};

export function getEventImage(event) {
  if (event?.banner_url) return event.banner_url;
  return '/images/campus-hero.jpg';
}

export function getCategoryOverlay(category = '') {
  const cat = String(category).toLowerCase();
  if (cat.includes('hackathon') || cat.includes('coding') || cat.includes('web')) {
    return 'linear-gradient(155deg, rgba(6, 20, 40, 0.55) 0%, rgba(29, 78, 216, 0.78) 100%)';
  }
  if (cat.includes('ai') || cat.includes('data')) {
    return 'linear-gradient(155deg, rgba(11, 31, 58, 0.58) 0%, rgba(3, 105, 161, 0.78) 100%)';
  }
  if (cat.includes('robot')) {
    return 'linear-gradient(155deg, rgba(11, 31, 58, 0.58) 0%, rgba(15, 118, 110, 0.76) 100%)';
  }
  if (cat.includes('cyber')) {
    return 'linear-gradient(155deg, rgba(15, 23, 42, 0.65) 0%, rgba(30, 58, 138, 0.82) 100%)';
  }
  if (cat.includes('workshop')) {
    return 'linear-gradient(155deg, rgba(11, 31, 58, 0.52) 0%, rgba(37, 99, 235, 0.72) 100%)';
  }
  return 'linear-gradient(155deg, rgba(6, 20, 40, 0.52) 0%, rgba(11, 31, 58, 0.84) 100%)';
}

export function getCategoryObjectPosition(category = '') {
  const cat = String(category).toLowerCase();
  if (cat.includes('hackathon') || cat.includes('coding')) return 'center 35%';
  if (cat.includes('ai') || cat.includes('data')) return '75% 40%';
  if (cat.includes('robot')) return '25% 55%';
  if (cat.includes('workshop')) return '60% 60%';
  if (cat.includes('cyber')) return '45% 25%';
  return 'center center';
}

export const EVENT_CATEGORIES = [
  'Hackathon',
  'Workshop',
  'Coding Contest',
  'Symposium',
  'Robotics',
  'AI & Data Science',
  'Cybersecurity',
  'Web & Cloud',
  'Paper Presentation',
  'Tech Talk',
];

export function formatDate(dateStr, opts = {}) {
  if (!dateStr) return 'TBD';
  const normalized = String(dateStr).length === 10 ? `${dateStr}T00:00:00` : dateStr;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...opts,
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hStr, mStr] = String(timeStr).split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${mStr || '00'} ${suffix}`;
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  if (num <= 0) return 'Free';
  return `₹${num.toLocaleString('en-IN')}`;
}

export function getStatusBadge(status) {
  switch (status) {
    case 'approved':
    case 'confirmed':
    case 'present':
    case 'checked_in':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'pending':
    case 'ongoing':
    case 'already_checked_in':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'upcoming':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'completed':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'rejected':
    case 'cancelled':
    case 'absent':
    case 'full':
    case 'registration_full':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'filling_fast':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'open':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function formatYearOfStudy(year) {
  const n = Number(year);
  if (!n || Number.isNaN(n)) return 'Not specified';
  if (n === 1) return '1st Year';
  if (n === 2) return '2nd Year';
  if (n === 3) return '3rd Year';
  if (n === 4) return '4th Year';
  if (n === 5) return '5th Year / PG';
  return `Year ${n}`;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}
