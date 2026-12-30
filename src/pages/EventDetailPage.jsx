import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  Trophy,
  CheckCircle2,
  QrCode,
  Award,
  Mail,
  ShieldCheck,
  Loader2,
  Ticket,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiError, getCertificateDownloadUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  formatDate,
  formatDateTime,
  formatTime,
  formatCurrency,
  getEventImage,
  getCategoryOverlay,
  getCategoryObjectPosition,
} from '../lib/utils';
import { PageLoader } from '../components/LoadingState';
import StatusPill from '../components/StatusPill';
import QrPassModal from '../components/QrPassModal';

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [myReg, setMyReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [teamName, setTeamName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data.event);
      setMyReg(data.my_registration);
    } catch (err) {
      toast.error(getApiError(err, 'Event not found.'));
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/registrations', {
        event_id: event.id,
        team_name: teamName.trim() || null,
      });
      toast.success('Registered! Your QR Event Pass is ready.');
      await loadEvent();
      setShowPass(true);
    } catch (err) {
      toast.error(getApiError(err, 'Registration failed.'));
      if (err?.response?.data?.code === 'REGISTRATION_FULL' || err?.response?.status === 409) {
        await loadEvent();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader label="Loading event details..." />;

  if (!event) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="card p-10">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">Event Not Found</h1>
          <Link to="/events" className="btn-primary mt-5">
            Browse All Events
          </Link>
        </div>
      </div>
    );
  }

  const heroImg = getEventImage(event);
  const overlayBg = getCategoryOverlay(event.category);
  const objPos = getCategoryObjectPosition(event.category);
  const capacity = Math.max(1, Number(event.max_capacity || 1));
  const registeredCount = Number(event.registered_count || 0);
  const availableSeats = Math.max(0, event.available_seats ?? event.seats_left ?? capacity - registeredCount);
  const fillPct = Math.min(100, Math.round((registeredCount / capacity) * 100));
  const isFull = Boolean(event.is_full ?? availableSeats <= 0);
  const isClosed =
    event.event_status === 'completed' ||
    event.event_status === 'cancelled' ||
    event.approval_status !== 'approved';
  const notYetOpen =
    Boolean(event.registration_open_date) && new Date(event.registration_open_date) > new Date();
  const deadlinePassed =
    Boolean(event.registration_deadline) && new Date(event.registration_deadline) < new Date();
  const requiresTeam = /team|member|2|3|4/i.test(event.team_size || '');

  return (
    <div className="pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#BAE6FD] transition hover:text-[#38BDF8]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Events
      </Link>

      {/* Hero Banner with Campus Photography */}
      <div className="relative overflow-hidden rounded-3xl border border-sky-300/25 bg-[#163A50] p-7 text-white shadow-2xl sm:p-10">
        <img
          src={heroImg}
          alt={event.title}
          style={{ objectPosition: objPos }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: overlayBg }}
        />
        <div className="relative z-10 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
            {event.department_code} · {event.department_name}
          </span>
          <span className="rounded-full bg-slate-950/35 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            {event.category}
          </span>
          <span className="rounded-full bg-slate-950/35 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            {event.mode}
          </span>
          <StatusPill status={event.event_status} className="border-white/30 bg-white/95" />
        </div>

        <h1 className="relative z-10 mt-5 max-w-4xl text-3xl font-extrabold tracking-tight sm:text-4xl">
          {event.title}
        </h1>
        <p className="relative z-10 mt-3 max-w-3xl text-sm leading-relaxed text-white/90 sm:text-base">
          {event.summary}
        </p>

        <div className="relative z-10 mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/90">
          <span className="inline-flex items-center gap-2">
            <Calendar className="h-4 w-4" /> {formatDate(event.event_date)}
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4" /> {formatTime(event.start_time)} – {formatTime(event.end_time)}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="h-4 w-4" /> {event.venue}
          </span>
        </div>
      </div>

      {/* Main Content + Sidebar */}
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-slate-900">About this Event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
              {event.description}
            </p>
          </div>

          {event.registration_instructions && (
            <div className="card p-6 sm:p-8">
              <h2 className="text-lg font-extrabold text-slate-900">Registration Instructions</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                {event.registration_instructions}
              </p>
            </div>
          )}

          {event.highlights?.length > 0 && (
            <div className="card p-6 sm:p-8">
              <h2 className="text-lg font-extrabold text-slate-900">What You&apos;ll Gain</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {event.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {event.rules?.length > 0 && (
            <div className="card p-6 sm:p-8">
              <h2 className="text-lg font-extrabold text-slate-900">Rules &amp; Guidelines</h2>
              <ul className="mt-4 space-y-2.5">
                {event.rules.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Faculty Event Coordinator
            </h2>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-base font-bold text-slate-900">{event.coordinator_name}</p>
                <p className="text-xs text-slate-500">Department of {event.department_name}</p>
              </div>
              <a
                href={`mailto:${event.coordinator_email}`}
                className="btn-secondary !py-2 text-xs"
              >
                <Mail className="h-3.5 w-3.5" /> {event.coordinator_email}
              </a>
            </div>
          </div>
        </div>

        {/* Sticky Registration Panel */}
        <div className="lg:col-span-1">
          <div className="card sticky top-24 p-6">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Entry Fee
                </p>
                <p className="text-3xl font-extrabold text-slate-900">
                  {formatCurrency(event.entry_fee)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Team Size
                </p>
                <p className="text-sm font-bold text-slate-800">{event.team_size}</p>
              </div>
            </div>

            {event.prize_pool && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-200/80 bg-amber-50 p-3">
                <Trophy className="h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">
                    Prizes &amp; Awards
                  </p>
                  <p className="text-sm font-bold text-amber-950">{event.prize_pool}</p>
                </div>
              </div>
            )}

            {/* Seats Progress */}
            <div className="mt-5">
              <div className="mb-2 grid grid-cols-3 gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-center">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Capacity</p>
                  <p className="text-sm font-extrabold tabular-nums text-slate-900">{capacity}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Registered</p>
                  <p className="text-sm font-extrabold tabular-nums text-blue-700">{registeredCount}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Available</p>
                  <p className={`text-sm font-extrabold tabular-nums ${isFull ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {availableSeats}
                  </p>
                </div>
              </div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Users className="h-3.5 w-3.5" />
                  {registeredCount} / {capacity} seats filled ({fillPct}%)
                </span>
                <span className={isFull ? 'font-extrabold text-rose-600' : 'font-extrabold text-emerald-600'}>
                  {isFull ? 'Registration Full' : `${availableSeats} left`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isFull || fillPct >= 90
                      ? 'bg-rose-500'
                      : fillPct >= 65
                      ? 'bg-amber-500'
                      : 'bg-blue-600'
                  }`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              {isFull && !isClosed && !myReg && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-extrabold">Registration Full</p>
                    <p className="text-[11px] text-rose-700">
                      Maximum capacity has been reached. Registration is automatically closed unless a seat opens up.
                    </p>
                  </div>
                </div>
              )}
              {event.registration_open_date && (
                <p className="mt-2 text-xs text-slate-500">
                  Registration opens:{' '}
                  <span className="font-semibold text-slate-700">
                    {formatDateTime(event.registration_open_date)}
                  </span>
                </p>
              )}
              <p className="mt-1.5 text-xs text-slate-500">
                Registration closes:{' '}
                <span className="font-semibold text-slate-700">
                  {formatDateTime(event.registration_deadline)}
                </span>
              </p>
            </div>

            {/* Already Registered State */}
            {myReg ? (
              <div className="mt-6 space-y-3">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
                  <p className="mt-1.5 text-sm font-extrabold text-emerald-900">
                    You&apos;re Registered!
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-emerald-700">
                    {myReg.ticket_code}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPass(true)}
                  className="btn-primary w-full"
                >
                  <QrCode className="h-4 w-4" /> View QR Entry Pass
                </button>

                {myReg.certificate_code && (
                  <a
                    href={getCertificateDownloadUrl(myReg.certificate_code)}
                    className="btn-secondary w-full border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  >
                    <Award className="h-4 w-4" /> Download Certificate PDF
                  </a>
                )}

                <Link to="/my-registrations" className="btn-secondary w-full">
                  <Ticket className="h-4 w-4" /> Go to My Registrations
                </Link>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="mt-6 space-y-3">
                {requiresTeam && !isClosed && !isFull && (
                  <div>
                    <label className="label-text">Team Name (optional)</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. ByteBuilders"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isClosed || isFull || notYetOpen || deadlinePassed || submitting}
                  className={
                    isFull && !isClosed && !notYetOpen && !deadlinePassed
                      ? 'inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-100 px-4 py-3 text-sm font-extrabold text-rose-700'
                      : 'btn-primary w-full py-3'
                  }
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isClosed
                    ? event.event_status === 'completed'
                      ? 'Event Completed'
                      : 'Registration Closed'
                    : notYetOpen
                    ? `Opens ${formatDate(event.registration_open_date)}`
                    : deadlinePassed
                    ? 'Registration Closed'
                    : isFull
                    ? 'Registration Full'
                    : isAuthenticated
                    ? `Confirm Registration (${formatCurrency(event.entry_fee)})`
                    : 'Sign In to Register'}
                </button>

                <p className="text-center text-[11px] text-slate-400">
                  Instant signed QR pass generated upon confirmation.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>

      {showPass && myReg && (
        <QrPassModal
          registration={{
            ...myReg,
            event_title: event.title,
            event_date: event.event_date,
            start_time: event.start_time,
            venue: event.venue,
            banner_theme: event.banner_theme,
            department_code: event.department_code,
          }}
          user={user}
          onClose={() => setShowPass(false)}
        />
      )}
      </div>
    </div>
  );
}
