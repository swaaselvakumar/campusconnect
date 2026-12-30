import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Lock,
  Loader2,
  Save,
  Mail,
  Building2,
  GraduationCap,
  Calendar,
  MapPin,
  Ticket,
  QrCode,
  Award,
  CheckCircle2,
  XCircle,
  Download,
  ExternalLink,
  IdCard,
  Settings,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiError, getCertificateDownloadUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatTime, formatYearOfStudy, getInitials } from '../lib/utils';
import StatusPill from '../components/StatusPill';
import QrPassModal from '../components/QrPassModal';
import { EmptyState } from '../components/LoadingState';

export default function ProfilePage() {
  const { user, updateUserLocal } = useAuth();
  const [profile, setProfile] = useState(user);
  const [departments, setDepartments] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [regsLoading, setRegsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('events');
  const [regFilter, setRegFilter] = useState('all');
  const [activePass, setActivePass] = useState(null);

  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    department_id: user?.department_id || '',
    roll_number: user?.roll_number || '',
    year_of_study: user?.year_of_study || '',
    phone: user?.phone || '',
  });

  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });

  const loadProfileData = useCallback(async () => {
    setRegsLoading(true);
    try {
      const [meRes, deptRes, regRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/departments'),
        api.get('/registrations/my'),
      ]);
      const freshUser = meRes.data.user;
      if (freshUser) {
        setProfile(freshUser);
        updateUserLocal(freshUser);
        setForm({
          full_name: freshUser.full_name || '',
          department_id: freshUser.department_id || '',
          roll_number: freshUser.roll_number || '',
          year_of_study: freshUser.year_of_study || '',
          phone: freshUser.phone || '',
        });
      }
      setDepartments(deptRes.data.departments || []);
      setRegistrations(regRes.data.registrations || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load profile details.'));
    } finally {
      setRegsLoading(false);
    }
  }, [updateUserLocal]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
        year_of_study: form.year_of_study ? Number(form.year_of_study) : null,
      });
      setProfile(data.user);
      updateUserLocal(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwSaving(true);
    try {
      await api.put('/auth/change-password', pwForm);
      setPwForm({ current_password: '', new_password: '' });
      toast.success('Password changed successfully!');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setPwSaving(false);
    }
  };

  const displayUser = profile || user;
  const confirmedCount = registrations.filter((r) => r.status === 'confirmed').length;
  const attendedCount = registrations.filter(
    (r) => r.status === 'confirmed' && r.attendance_status === 'present'
  ).length;
  const cancelledCount = registrations.filter((r) => r.status === 'cancelled').length;
  const certsCount = registrations.filter((r) => Boolean(r.certificate_code)).length;

  const filteredRegistrations = registrations.filter((r) => {
    if (regFilter === 'confirmed') return r.status === 'confirmed';
    if (regFilter === 'attended') return r.status === 'confirmed' && r.attendance_status === 'present';
    if (regFilter === 'cancelled') return r.status === 'cancelled';
    return true;
  });

  const departmentLabel = displayUser?.department_name
    ? displayUser?.department_code
      ? `${displayUser.department_code} — ${displayUser.department_name}`
      : displayUser.department_name
    : displayUser?.department_code || 'Not assigned';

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
        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#22D3EE] text-xl font-extrabold text-[#031326] shadow-lg shadow-cyan-500/30 ring-2 ring-cyan-200/40">
                {getInitials(displayUser?.full_name || 'CC')}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                    {displayUser?.role === 'student' ? 'Student Profile' : 'Account Profile'}
                  </p>
                  <span className="rounded-full border border-cyan-300/35 bg-[#102B3F]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#BAE6FD]">
                    {displayUser?.role}
                  </span>
                </div>
                <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white">
                  {displayUser?.full_name || 'Student'}
                </h1>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-sky-100/85">
                  <Mail className="h-3.5 w-3.5 text-[#38BDF8]" />
                  {displayUser?.email}
                </p>
              </div>
            </div>
            <Link to="/events" className="btn-primary w-fit px-5 py-2.5">
              <Calendar className="h-4 w-4" /> Explore Events
            </Link>
          </div>
        </div>
      </section>

      <div className="relative z-20 mx-auto -mt-12 max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Student Identity Details Card */}
        <div className="card p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/70 bg-white/75 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Full Name
                </p>
                <p className="mt-0.5 truncate text-sm font-extrabold text-[#0B2233]">
                  {displayUser?.full_name || '—'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/70 bg-white/75 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                <Mail className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Email Address
                </p>
                <p className="mt-0.5 truncate text-sm font-extrabold text-[#0B2233]">
                  {displayUser?.email || '—'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/70 bg-white/75 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Department
                </p>
                <p className="mt-0.5 truncate text-sm font-extrabold text-[#0B2233]" title={departmentLabel}>
                  {departmentLabel}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-sky-200/70 bg-white/75 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Year of Study
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#0B2233]">
                  {formatYearOfStudy(displayUser?.year_of_study)}
                </p>
                {displayUser?.roll_number && (
                  <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] font-bold text-slate-500">
                    <IdCard className="h-3 w-3" /> {displayUser.roll_number}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-sky-200/70 pt-4 sm:grid-cols-4">
            {[
              { label: 'Total Registered', value: registrations.length, icon: Ticket, color: 'text-blue-700' },
              { label: 'Confirmed', value: confirmedCount, icon: CheckCircle2, color: 'text-emerald-700' },
              { label: 'Attended', value: attendedCount, icon: Award, color: 'text-indigo-700' },
              { label: 'Cancelled', value: cancelledCount, icon: XCircle, color: 'text-rose-700' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/60 px-3.5 py-2.5"
              >
                <stat.icon className={`h-4 w-4 shrink-0 ${stat.color}`} />
                <div>
                  <p className="text-lg font-extrabold leading-none tabular-nums text-[#0B2233]">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section Tabs */}
        <div className="card-dark mt-6 flex gap-2 overflow-x-auto p-2">
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'events'
                ? 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-[#061826] shadow-md shadow-sky-500/20'
                : 'text-slate-200 hover:bg-[#1E4B68] hover:text-white'
            }`}
          >
            <Ticket className="h-4 w-4" />
            Registered Events
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeTab === 'events' ? 'bg-[#061826]/15 text-[#061826]' : 'bg-[#102B3F] text-[#7DD3FC]'
              }`}
            >
              {registrations.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'settings'
                ? 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-[#061826] shadow-md shadow-sky-500/20'
                : 'text-slate-200 hover:bg-[#1E4B68] hover:text-white'
            }`}
          >
            <Settings className="h-4 w-4" />
            Edit Profile &amp; Password
          </button>
        </div>

        {/* TAB 1: REGISTERED EVENTS */}
        {activeTab === 'events' && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-white">All Registered Events</h2>
                <p className="text-xs text-sky-100/75">
                  View every event you&apos;ve registered for along with your registration and attendance status.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: 'All', count: registrations.length },
                  { id: 'confirmed', label: 'Confirmed', count: confirmedCount },
                  { id: 'attended', label: 'Attended', count: attendedCount },
                  { id: 'cancelled', label: 'Cancelled', count: cancelledCount },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRegFilter(f.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      regFilter === f.id
                        ? 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-[#061826]'
                        : 'border border-sky-300/25 bg-[#102B3F]/80 text-sky-100 hover:bg-[#1E4B68]'
                    }`}
                  >
                    {f.label} ({f.count})
                  </button>
                ))}
              </div>
            </div>

            {regsLoading ? (
              <div className="card flex items-center justify-center gap-2 p-12 text-sm font-semibold text-slate-600">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                Loading registered events...
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <EmptyState
                icon={Ticket}
                title={
                  regFilter === 'all'
                    ? 'No event registrations yet'
                    : `No ${regFilter} registrations found`
                }
                description={
                  regFilter === 'all'
                    ? 'Browse upcoming hackathons, workshops, and coding contests to reserve your seat.'
                    : 'Try switching the filter pill above to see your other registrations.'
                }
                action={
                  regFilter === 'all' ? (
                    <Link to="/events" className="btn-primary">
                      Browse Technical Events
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRegFilter('all')}
                      className="btn-secondary"
                    >
                      Show All Registrations
                    </button>
                  )
                }
              />
            ) : (
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">Event</th>
                        <th className="px-4 py-3.5">Schedule &amp; Venue</th>
                        <th className="px-4 py-3.5">Ticket ID</th>
                        <th className="px-4 py-3.5">Registration Status</th>
                        <th className="px-4 py-3.5">Attendance</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRegistrations.map((reg) => (
                        <tr key={reg.id} className="transition hover:bg-sky-50/60">
                          <td className="px-5 py-4">
                            <Link
                              to={`/events/${reg.event_slug || reg.event_id}`}
                              className="font-bold text-[#0B2233] transition hover:text-[#0284C7]"
                            >
                              {reg.event_title}
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">
                                {reg.department_code}
                              </span>
                              <span>{reg.category}</span>
                              <span>·</span>
                              <span>{reg.mode}</span>
                              {reg.team_name && (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">
                                  Team: {reg.team_name}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-xs text-slate-600">
                            <p className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                              <Calendar className="h-3.5 w-3.5 text-blue-600" />
                              {formatDate(reg.event_date)} · {formatTime(reg.start_time)}
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-slate-500">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="truncate">{reg.venue}</span>
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-800">
                              {reg.ticket_code}
                            </span>
                            <p className="mt-1 text-[10px] font-semibold text-slate-400">
                              {formatDate(reg.registered_at)}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <StatusPill status={reg.status} />
                          </td>
                          <td className="px-4 py-4">
                            {reg.status === 'cancelled' ? (
                              <span className="text-xs font-medium text-slate-400">—</span>
                            ) : (
                              <StatusPill
                                status={reg.attendance_status}
                                label={reg.attendance_status === 'present' ? 'Present' : 'Not Checked In'}
                              />
                            )}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {reg.status === 'confirmed' && (
                                <button
                                  type="button"
                                  onClick={() => setActivePass(reg)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                                >
                                  <QrCode className="h-3.5 w-3.5" /> Pass
                                </button>
                              )}
                              {reg.certificate_code && (
                                <a
                                  href={getCertificateDownloadUrl(reg.certificate_code)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                                >
                                  <Download className="h-3.5 w-3.5" /> Cert
                                </a>
                              )}
                              <Link
                                to={`/events/${reg.event_slug || reg.event_id}`}
                                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50"
                                title="View Event Details"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {certsCount > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-emerald-50/60 px-5 py-3 text-xs">
                    <span className="font-semibold text-emerald-900">
                      You have earned <strong>{certsCount}</strong> verified certificate{certsCount === 1 ? '' : 's'}.
                    </span>
                    <Link
                      to="/my-registrations"
                      className="font-bold text-emerald-700 hover:underline"
                    >
                      Open My Registrations &amp; Certificates →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: EDIT PROFILE & PASSWORD (Preserved existing settings) */}
        {activeTab === 'settings' && (
          <div className="mt-6 grid gap-6">
            <form onSubmit={handleSaveProfile} className="card p-6 sm:p-8">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                <User className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-[#0B1F3A]">Account Information</h2>
                <span className="ml-auto rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-blue-700">
                  {displayUser?.role}
                </span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Full Name</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Email Address</label>
                  <input
                    type="email"
                    disabled
                    className="input-field bg-slate-100 text-slate-500"
                    value={displayUser?.email || ''}
                  />
                </div>
                <div>
                  <label className="label-text">Department</label>
                  <select
                    className="input-field"
                    value={form.department_id}
                    onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                  >
                    <option value="">None / Central</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Roll / Employee Number</label>
                  <input
                    type="text"
                    className="input-field font-mono uppercase"
                    value={form.roll_number}
                    onChange={(e) => setForm({ ...form, roll_number: e.target.value.toUpperCase() })}
                  />
                </div>
                <div>
                  <label className="label-text">Year of Study</label>
                  <select
                    className="input-field"
                    value={form.year_of_study}
                    onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
                  >
                    <option value="">N/A</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                    <option value="5">5th Year / PG</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Phone Number</label>
                  <input
                    type="tel"
                    className="input-field"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Changes
                </button>
              </div>
            </form>

            <form onSubmit={handleChangePassword} className="card p-6 sm:p-8">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                <Lock className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-[#0B1F3A]">Change Password</h2>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Current Password</label>
                  <input
                    type="password"
                    required
                    className="input-field"
                    value={pwForm.current_password}
                    onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="input-field"
                    value={pwForm.new_password}
                    onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button type="submit" disabled={pwSaving} className="btn-secondary">
                  {pwSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Update Password
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {activePass && (
        <QrPassModal
          registration={activePass}
          user={displayUser}
          onClose={() => setActivePass(null)}
        />
      )}
    </div>
  );
}
