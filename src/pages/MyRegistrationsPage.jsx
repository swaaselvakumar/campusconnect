import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  QrCode,
  Award,
  Calendar,
  MapPin,
  Download,
  ExternalLink,
  CheckCircle2,
  XCircle,
  BadgeCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiError, getCertificateDownloadUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  formatDate,
  formatTime,
  formatDateTime,
  getEventImage,
  getCategoryOverlay,
  getCategoryObjectPosition,
} from '../lib/utils';
import { PageLoader, EmptyState } from '../components/LoadingState';
import StatusPill from '../components/StatusPill';
import QrPassModal from '../components/QrPassModal';

export default function MyRegistrationsPage() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [activePass, setActivePass] = useState(null);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/registrations/my');
      setRegistrations(data.registrations || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load registrations.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleCancel = async (reg) => {
    if (!window.confirm(`Cancel your registration for "${reg.event_title}"?`)) return;
    try {
      await api.patch(`/registrations/${reg.id}/cancel`);
      toast.success('Registration cancelled.');
      loadRegistrations();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <PageLoader label="Loading your registrations & QR passes..." />;

  const upcoming = registrations.filter(
    (r) => r.status === 'confirmed' && r.attendance_status !== 'present'
  );
  const attended = registrations.filter(
    (r) => r.status === 'confirmed' && r.attendance_status === 'present'
  );
  const certs = registrations.filter((r) => Boolean(r.certificate_code));
  const cancelled = registrations.filter((r) => r.status === 'cancelled');

  const tabItems = [
    { id: 'upcoming', label: 'Upcoming Passes', count: upcoming.length },
    { id: 'attended', label: 'Attended', count: attended.length },
    { id: 'certificates', label: 'Certificates', count: certs.length },
    { id: 'cancelled', label: 'Cancelled', count: cancelled.length },
  ];

  const displayed =
    tab === 'upcoming'
      ? upcoming
      : tab === 'attended'
      ? attended
      : tab === 'certificates'
      ? certs
      : cancelled;

  return (
    <div className="pb-16">
      {/* Futuristic AI Network Banner Header */}
      <section className="relative overflow-hidden border-b border-cyan-400/20 bg-[#050E24]/55 text-white backdrop-blur-md">
        <img
          src="/images/campus-hero.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-15"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(110deg, rgba(4, 11, 26, 0.85) 0%, rgba(7, 26, 54, 0.65) 60%, rgba(168, 85, 247, 0.22) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                Student Portal
              </p>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                My Registrations
              </h1>
              <p className="mt-1.5 text-sm text-sky-100/85">
                Manage your event seats, pull up QR entry passes, and download verified PDF certificates.
              </p>
            </div>
            <Link to="/events" className="btn-primary w-fit px-5 py-2.5">
              <Calendar className="h-4 w-4" /> Explore More Events
            </Link>
          </div>
        </div>
      </section>

      <div className="relative z-20 mx-auto -mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Registered', value: registrations.filter((r) => r.status === 'confirmed').length, icon: Ticket },
          { label: 'Upcoming Passes', value: upcoming.length, icon: QrCode },
          { label: 'Events Attended', value: attended.length, icon: CheckCircle2 },
          { label: 'Certificates Earned', value: certs.length, icon: Award },
        ].map((kpi) => (
          <div key={kpi.label} className="stat-card group flex items-center gap-4">
            <div className="stat-icon group-hover:scale-105">
              <kpi.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold tabular-nums text-[#07192F]">{kpi.value}</p>
              <p className="text-xs font-bold text-[#2B5272]">{kpi.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-sky-300/20 pb-3">
        {tabItems.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-[#061826] shadow-md shadow-sky-500/20'
                : 'border border-sky-300/25 bg-[#163A50]/85 text-slate-100 hover:bg-[#1E4B68]'
            }`}
          >
            {t.label}
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                tab === t.id ? 'bg-[#061826]/15 text-[#061826]' : 'bg-[#102B3F] text-[#7DD3FC]'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Cards List */}
      <div className="mt-6">
        {displayed.length === 0 ? (
          <EmptyState
            icon={tab === 'certificates' ? Award : Ticket}
            title={
              tab === 'certificates'
                ? 'No certificates issued yet'
                : tab === 'attended'
                ? 'No verified attendance yet'
                : tab === 'cancelled'
                ? 'No cancelled registrations'
                : 'No upcoming event passes'
            }
            description={
              tab === 'upcoming'
                ? 'Discover exciting hackathons, workshops, and coding contests happening across departments.'
                : tab === 'certificates'
                ? 'Attend an event and get your QR code scanned — your PDF certificate will unlock right here.'
                : 'Nothing to display in this tab right now.'
            }
            action={
              tab === 'upcoming' && (
                <Link to="/events" className="btn-primary">
                  Browse Technical Events
                </Link>
              )
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {displayed.map((reg) => {
              const img = getEventImage(reg);
              const overlay = getCategoryOverlay(reg.category);
              const objPos = getCategoryObjectPosition(reg.category);
              return (
                <div key={reg.id} className="card flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-soft">
                  <div className="relative h-28 w-full overflow-hidden bg-[#0B1F3A]">
                    <img
                      src={img}
                      alt={reg.event_title}
                      style={{ objectPosition: objPos }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0" style={{ background: overlay }} />
                    <div className="relative z-10 flex h-full flex-col justify-between p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B1F3A]">
                          {reg.department_code} · {reg.category}
                        </span>
                        {reg.status === 'cancelled' ? (
                          <StatusPill status="cancelled" className="bg-white/95" />
                        ) : reg.attendance_status === 'present' ? (
                          <StatusPill status="present" label="Attendance Verified" className="bg-white/95" />
                        ) : (
                          <StatusPill status="upcoming" label="Pass Active" className="bg-white/95" />
                        )}
                      </div>
                      <Link
                        to={`/events/${reg.event_slug || reg.event_id}`}
                        className="line-clamp-1 text-base font-extrabold text-white drop-shadow-sm hover:text-blue-200"
                      >
                        {reg.event_title}
                      </Link>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">

                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <p className="inline-flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(reg.event_date)} · {formatTime(reg.start_time)}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {reg.venue}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="text-slate-400">Ticket ID: </span>
                        <span className="font-mono font-bold text-slate-800">{reg.ticket_code}</span>
                      </div>
                      {reg.team_name && (
                        <div>
                          <span className="text-slate-400">Team: </span>
                          <span className="font-bold text-slate-700">{reg.team_name}</span>
                        </div>
                      )}
                    </div>

                    {reg.checked_in_at && (
                      <p className="mt-2.5 text-[11px] font-medium text-emerald-700">
                        Checked in on {formatDateTime(reg.checked_in_at)}
                      </p>
                    )}

                    {/* Certificate Card Banner */}
                    {reg.certificate_code && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                        <div className="flex items-center gap-2.5">
                          <BadgeCheck className="h-5 w-5 text-emerald-600" />
                          <div>
                            <p className="text-xs font-bold capitalize text-emerald-900">
                              Certificate of {reg.certificate_type}
                            </p>
                            <p className="font-mono text-[11px] text-emerald-700">
                              {reg.certificate_code}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/verify/${reg.certificate_code}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Verify
                          </Link>
                          <a
                            href={getCertificateDownloadUrl(reg.certificate_code)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Action Row */}
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      {reg.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => setActivePass(reg)}
                          className="btn-primary flex-1 !py-2 text-xs"
                        >
                          <QrCode className="h-3.5 w-3.5" /> Open QR Pass
                        </button>
                      )}
                      {reg.status === 'confirmed' && reg.attendance_status !== 'present' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(reg)}
                          className="btn-danger !py-2 text-xs"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activePass && (
        <QrPassModal
          registration={activePass}
          user={user}
          onClose={() => setActivePass(null)}
        />
      )}
      </div>
    </div>
  );
}
