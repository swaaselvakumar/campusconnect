import { X, Calendar, MapPin, Copy, Printer, CheckCircle2, Ticket } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { formatDate, formatTime, BANNER_THEMES } from '../lib/utils';

export default function QrPassModal({ registration, user, onClose }) {
  if (!registration) return null;
  const theme = BANNER_THEMES[registration.banner_theme] || BANNER_THEMES.indigo;

  const copyCode = () => {
    navigator.clipboard.writeText(registration.ticket_code);
    toast.success('Ticket code copied!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="print-only-card relative w-full max-w-md overflow-hidden rounded-3xl border border-[#BFE0EE] bg-[#E8F3F8] text-[#0B2233] shadow-2xl">
        {/* Top Banner */}
        <div className={`relative bg-gradient-to-br ${theme.gradient} px-6 pb-8 pt-6 text-white`}>
          <button
            type="button"
            onClick={onClose}
            className="no-print absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/80">
            <Ticket className="h-4 w-4" /> CampusConnect Entry Pass
          </div>
          <h3 className="mt-2 pr-8 text-xl font-extrabold leading-tight">
            {registration.event_title}
          </h3>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-white/90">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(registration.event_date)} · {formatTime(registration.start_time)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {registration.venue}
            </span>
          </div>
        </div>

        {/* Perforation notch effect */}
        <div className="relative -mt-4 flex flex-col items-center px-6 pb-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-md">
            <QRCodeSVG
              value={registration.qr_token || registration.ticket_code}
              size={196}
              level="M"
              includeMargin={false}
              fgColor="#0F172A"
            />
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 px-4 py-2 font-mono text-sm font-bold tracking-wider text-indigo-800 hover:bg-indigo-100"
          >
            {registration.ticket_code}
            <Copy className="h-3.5 w-3.5 text-indigo-500" />
          </button>

          {registration.attendance_status === 'present' ? (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Attendance Verified
            </div>
          ) : (
            <p className="mt-2.5 text-center text-xs text-slate-500">
              Show this QR code to the department coordinator at the event check-in desk.
            </p>
          )}

          {/* Attendee Info */}
          <div className="mt-5 grid w-full grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs">
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Participant</p>
              <p className="mt-0.5 font-bold text-slate-900">{user?.full_name}</p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Roll Number</p>
              <p className="mt-0.5 font-bold text-slate-900">{user?.roll_number || '—'}</p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Department</p>
              <p className="mt-0.5 font-bold text-slate-900">
                {user?.department_code || registration.department_code}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-400">Team</p>
              <p className="mt-0.5 font-bold text-slate-900">
                {registration.team_name || 'Individual'}
              </p>
            </div>
          </div>

          <div className="no-print mt-5 flex w-full gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary flex-1"
            >
              <Printer className="h-4 w-4" /> Print / Save Pass
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
