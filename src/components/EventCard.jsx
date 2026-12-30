import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, Trophy, ArrowRight, CheckCircle2, Building2 } from 'lucide-react';
import {
  formatDate,
  formatTime,
  formatCurrency,
  getEventImage,
  getCategoryOverlay,
  getCategoryObjectPosition,
} from '../lib/utils';

export default function EventCard({ event }) {
  const imageSrc = getEventImage(event);
  const overlayBg = getCategoryOverlay(event.category);
  const objPos = getCategoryObjectPosition(event.category);
  const capacity = Math.max(1, Number(event.max_capacity || 1));
  const registered = Number(event.registered_count || 0);
  const availableSeats = Math.max(0, event.available_seats ?? event.seats_left ?? capacity - registered);
  const fillPct = Math.min(100, Math.round((registered / capacity) * 100));
  const isFull = event.is_full ?? registered >= capacity;
  const isEnded = event.event_status === 'completed' || event.event_status === 'cancelled';

  return (
    <Link
      to={`/events/${event.slug || event.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-sky-200/80 bg-gradient-to-br from-[#F0F9FF]/95 via-[#E4F3FE]/[0.92] to-[#FFFFFF]/[0.92] text-[#07192F] shadow-[0_18px_40px_-12px_rgba(2,8,23,0.6),0_0_0_1px_rgba(56,189,248,0.14)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 hover:border-[#22D3EE] hover:shadow-[0_24px_48px_-12px_rgba(34,211,238,0.34)]"
    >
      {/* Campus / Event Photograph Header */}
      <div className="relative h-48 overflow-hidden bg-[#102B3F]">
        <img
          src={imageSrc}
          alt={event.title}
          loading="lazy"
          style={{ objectPosition: objPos }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0" style={{ background: overlayBg }} />

        {/* Top Badges */}
        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#E8F3F8]/95 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-[#0B2233] shadow-sm">
            {event.department_code}
          </span>
          <div className="flex items-center gap-1.5">
            {event.is_registered ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                <CheckCircle2 className="h-3 w-3" /> Registered
              </span>
            ) : isFull && !isEnded ? (
              <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                Registration Full
              </span>
            ) : null}
            <span className="rounded-full border border-sky-200/30 bg-[#102B3F]/80 px-2.5 py-1 text-[11px] font-semibold text-[#E0F2FE] backdrop-blur-sm">
              {event.category}
            </span>
          </div>
        </div>

        {/* Bottom Date Overlay */}
        <div className="absolute inset-x-4 bottom-3.5 flex items-center justify-between text-xs font-semibold text-white">
          <span className="inline-flex items-center gap-1.5 drop-shadow-sm">
            <Calendar className="h-3.5 w-3.5 text-[#38BDF8]" />
            {formatDate(event.event_date)} · {formatTime(event.start_time)}
          </span>
          <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
            {event.mode}
          </span>
        </div>
      </div>

      {/* Icy Blue Body */}
      <div className="flex flex-1 flex-col p-5">
        {event.department_name && (
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0284C7]">
            <Building2 className="h-3 w-3 shrink-0" />
            <span className="truncate">{event.department_name}</span>
          </p>
        )}

        <h3 className="mt-1.5 line-clamp-2 text-lg font-extrabold leading-snug tracking-tight text-[#0B2233] transition group-hover:text-[#0284C7]">
          {event.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#2C5066]">{event.summary}</p>

        <div className="mt-4 space-y-2 text-xs text-[#284B60]">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
            <span className="truncate font-semibold">{event.venue}</span>
          </div>
          {event.prize_pool && (
            <div className="flex items-center gap-2">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span className="truncate font-bold text-[#102B3F]">{event.prize_pool}</span>
            </div>
          )}
        </div>

        {/* Capacity Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-[#3B5F75]">
              <Users className="h-3.5 w-3.5" />
              {registered}/{capacity} seats filled
            </span>
            <span
              className={`font-extrabold ${
                isEnded
                  ? 'text-[#4B6C80]'
                  : isFull
                  ? 'text-rose-700'
                  : 'text-emerald-700'
              }`}
            >
              {isEnded
                ? event.event_status === 'cancelled'
                  ? 'Cancelled'
                  : 'Completed'
                : isFull
                ? 'Registration Full'
                : `${availableSeats} seat${availableSeats === 1 ? '' : 's'} available`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#C7E1ED]">
            <div
              className={`h-full rounded-full transition-all ${
                fillPct >= 90
                  ? 'bg-rose-500'
                  : fillPct >= 65
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8]'
              }`}
              style={{ width: `${fillPct}%` }}
            />
          </div>
        </div>

        {/* Footer with Cyan-Blue Gradient Button */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-sky-200/70 pt-4">
          <span className="text-base font-extrabold text-[#07192F]">
            {formatCurrency(event.entry_fee)}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              !event.is_registered && !isEnded && isFull
                ? 'border border-rose-200 bg-rose-100 text-rose-700'
                : 'bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#22D3EE] text-[#031326] shadow-md shadow-cyan-500/25 group-hover:brightness-110 group-hover:shadow-cyan-400/40'
            }`}
          >
            {event.is_registered
              ? 'View Pass'
              : event.event_status === 'completed'
              ? 'View Recap'
              : event.event_status === 'cancelled'
              ? 'Cancelled'
              : isFull
              ? 'Registration Full'
              : 'Register Now'}
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
