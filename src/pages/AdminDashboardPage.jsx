import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  Building2,
  Users,
  Award,
  Plus,
  Check,
  X,
  Edit3,
  Trash2,
  Search,
  Star,
  Download,
  Calendar,
  CalendarClock,
  QrCode,
  Loader2,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import toast from 'react-hot-toast';
import { api, getApiError, getCertificateDownloadUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDateTime, formatCurrency } from '../lib/utils';
import StatusPill from '../components/StatusPill';
import EventFormModal from '../components/EventFormModal';
import { PageLoader } from '../components/LoadingState';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState(null);
  const [allEvents, setAllEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [certificates, setCertificates] = useState([]);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  const [eventStatSearch, setEventStatSearch] = useState('');
  const [eventStatFilter, setEventStatFilter] = useState('all');

  // Event Modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  // Department Modal
  const [deptFormOpen, setDeptFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({
    code: '',
    name: '',
    hod_name: '',
    description: '',
    accent_color: '#4F46E5',
  });
  const [savingDept, setSavingDept] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, evRes, deptRes, certRes] = await Promise.all([
        api.get('/dashboard/admin/overview'),
        api.get('/events?include_all=true&sort=newest'),
        api.get('/departments'),
        api.get('/dashboard/admin/certificates'),
      ]);
      setOverview(ovRes.data);
      setAllEvents(evRes.data.events || []);
      setDepartments(deptRes.data.departments || []);
      setCertificates(certRes.data.certificates || []);
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load admin overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (userSearch.trim()) params.set('search', userSearch.trim());
      if (userRoleFilter !== 'all') params.set('role', userRoleFilter);
      const { data } = await api.get(`/dashboard/admin/users?${params.toString()}`);
      setUsers(data.users || []);
    } catch (err) {
      toast.error(getApiError(err));
    }
  }, [userSearch, userRoleFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (tab === 'users') {
      const t = setTimeout(loadUsers, 200);
      return () => clearTimeout(t);
    }
  }, [tab, loadUsers]);

  const handleApproval = async (eventId, approval_status) => {
    try {
      await api.patch(`/events/${eventId}/approval`, { approval_status });
      toast.success(`Event ${approval_status}!`);
      loadAll();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleToggleFeatured = async (ev) => {
    try {
      await api.patch(`/events/${ev.id}/approval`, {
        approval_status: ev.approval_status,
        is_featured: !ev.is_featured,
      });
      toast.success(ev.is_featured ? 'Removed from featured.' : 'Featured on home page!');
      loadAll();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}"? This removes all its registrations.`)) return;
    try {
      await api.delete(`/events/${ev.id}`);
      toast.success('Event deleted.');
      loadAll();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const openDeptModal = (dept = null) => {
    setEditingDept(dept);
    setDeptForm(
      dept
        ? {
            code: dept.code,
            name: dept.name,
            hod_name: dept.hod_name || '',
            description: dept.description || '',
            accent_color: dept.accent_color || '#4F46E5',
          }
        : { code: '', name: '', hod_name: '', description: '', accent_color: '#4F46E5' }
    );
    setDeptFormOpen(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    setSavingDept(true);
    try {
      if (editingDept) {
        await api.put(`/departments/${editingDept.id}`, deptForm);
        toast.success('Department updated!');
      } else {
        await api.post('/departments', deptForm);
        toast.success('Department created!');
      }
      setDeptFormOpen(false);
      loadAll();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSavingDept(false);
    }
  };

  const handleDeleteDept = async (dept) => {
    if (!window.confirm(`Delete department ${dept.code}?`)) return;
    try {
      await api.delete(`/departments/${dept.id}`);
      toast.success('Department deleted.');
      loadAll();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleUpdateUser = async (targetUser, patch) => {
    try {
      await api.patch(`/dashboard/admin/users/${targetUser.id}`, patch);
      toast.success(`Updated ${targetUser.full_name}.`);
      loadUsers();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <PageLoader label="Loading Admin Control Center..." />;

  const kpis = overview?.kpis || {};
  const pendingEvents = overview?.pendingEvents || [];
  const byEvent = overview?.byEvent || [];
  const byCategory = overview?.byCategory || [];
  const registrationTrend = overview?.registrationTrend || [];
  const dbLabel = overview?.driver === 'sqlite' ? 'SQLite' : overview?.driver === 'mysql' ? 'MySQL' : 'database';
  const attendancePct =
    kpis.total_registrations > 0
      ? Math.round((Number(kpis.total_attended || 0) / Number(kpis.total_registrations)) * 100)
      : 0;

  const CHART_COLORS = ['#0284C7', '#0B1F3A', '#10B981', '#6366F1', '#F59E0B', '#EC4899', '#14B8A6', '#8B5CF6'];

  const filteredEventStats = byEvent.filter((ev) => {
    const q = eventStatSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ev.title.toLowerCase().includes(q) ||
      (ev.department_code || '').toLowerCase().includes(q) ||
      (ev.category || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (eventStatFilter === 'upcoming') return ev.event_status === 'upcoming' && ev.approval_status === 'approved';
    if (eventStatFilter === 'full') return ev.is_full;
    if (eventStatFilter === 'open') return !ev.is_full && ev.event_status === 'upcoming' && ev.approval_status === 'approved';
    return true;
  });

  const categoryChartData = byCategory.map((c) => ({
    name: c.category,
    value: Number(c.registrations_count || 0),
    events: Number(c.events_count || 0),
  }));
  const hasCategoryRegs = categoryChartData.some((c) => c.value > 0);

  const eventChartData = byEvent
    .filter((ev) => ev.approval_status === 'approved')
    .slice(0, 10)
    .map((ev) => ({
      name: ev.short_title || ev.title,
      fullTitle: ev.title,
      department: ev.department_code,
      registered: ev.registered_count,
      attended: ev.attended_count,
      available: ev.available_seats,
      capacity: ev.max_capacity,
      fillPct: ev.fill_percentage,
    }));

  const navTabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'approvals', label: 'Events & Approvals', icon: ClipboardCheck, badge: pendingEvents.length },
    { id: 'departments', label: 'Departments', icon: Building2 },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'certificates', label: 'Certificates', icon: Award },
  ];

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
                Institutional Administration
              </p>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Admin Dashboard
              </h1>
              <p className="mt-1.5 text-sm text-sky-100/85">
                Approve events, manage departments &amp; coordinators, and track campus-wide engagement.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setEventModalOpen(true);
              }}
              className="btn-primary w-fit px-5 py-2.5"
            >
              <Plus className="h-4 w-4" /> Publish Event
            </button>
          </div>
        </div>
      </section>

      <div className="relative z-20 mx-auto -mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Tabs */}
      <div className="card-dark flex gap-2 overflow-x-auto p-2">
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-[#061826] shadow-md shadow-sky-500/20'
                : 'text-slate-200 hover:bg-[#1E4B68] hover:text-white'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
            {t.badge > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  tab === t.id ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-7 space-y-6">
          {/* KPI Cards Row */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {[
              {
                label: 'Registered Students',
                value: kpis.total_students || 0,
                sub: `${kpis.active_registered_students || 0} enrolled in events`,
                icon: Users,
              },
              {
                label: 'Total Events',
                value: kpis.total_events || 0,
                sub: `${kpis.pending_approvals || 0} pending approval`,
                icon: Calendar,
              },
              {
                label: 'Total Registrations',
                value: kpis.total_registrations || 0,
                sub: `${attendancePct}% attendance · ${kpis.total_cancelled || 0} cancelled`,
                icon: QrCode,
              },
              {
                label: 'Upcoming Events',
                value: kpis.upcoming_events || 0,
                sub: `${kpis.full_events || 0} full · ${kpis.total_available_seats ?? 0} seats open`,
                icon: CalendarClock,
              },
              {
                label: 'Certificates Issued',
                value: kpis.total_certificates || 0,
                sub: `Across ${kpis.total_departments || 0} departments`,
                icon: Award,
              },
            ].map((k) => (
              <div key={k.label} className="stat-card group">
                <div className="stat-icon group-hover:scale-105">
                  <k.icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-3xl font-extrabold tabular-nums text-[#07192F]">{k.value}</p>
                <p className="text-xs font-extrabold text-[#173D5C]">{k.label}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#466A82]">{k.sub}</p>
              </div>
            ))}
          </div>

          {/* Primary Chart: Event-wise Registration Statistics */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                  Event-wise Registration Statistics
                </h2>
                <p className="text-xs text-slate-500">
                  Registered seats, attended participants, and available capacity across approved events (live from {dbLabel}).
                </p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {eventChartData.length} approved event{eventChartData.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="mt-5 h-80 w-full">
              {eventChartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No approved events to visualize yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventChartData} margin={{ top: 8, right: 16, left: 0, bottom: 32 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      angle={-22}
                      textAnchor="end"
                      interval={0}
                      height={64}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12px',
                      }}
                      formatter={(value, name) => [value, name]}
                      labelFormatter={(_, payload) => {
                        const item = payload?.[0]?.payload;
                        if (!item) return '';
                        return `${item.fullTitle} (${item.department}) — ${item.fillPct}% full`;
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar dataKey="registered" name="Registered" fill="#0284C7" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="attended" name="Attended" fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="available" name="Available Seats" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Analytics Charts Row: Department + Category Donut */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recharts Department Participation Chart */}
            <div className="card p-6 lg:col-span-2">
              <h2 className="text-base font-extrabold text-slate-900">
                Registrations &amp; Attendance by Department
              </h2>
              <p className="text-xs text-slate-500">Live breakdown from {dbLabel} event records.</p>
              <div className="mt-5 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview?.byDepartment || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="registrations_count" name="Registrations" fill="#0B1F3A" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="attended_count" name="Attended" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Distribution Pie Chart */}
            <div className="card p-6">
              <h2 className="text-base font-extrabold text-slate-900">
                Registrations by Category
              </h2>
              <p className="text-xs text-slate-500">Distribution across technical tracks.</p>
              <div className="mt-4 h-72 w-full">
                {categoryChartData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    No category data yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={hasCategoryRegs ? categoryChartData.filter((c) => c.value > 0) : categoryChartData}
                        dataKey={hasCategoryRegs ? 'value' : 'events'}
                        nameKey="name"
                        cx="50%"
                        cy="45%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {(hasCategoryRegs ? categoryChartData.filter((c) => c.value > 0) : categoryChartData).map(
                          (_, idx) => (
                            <Cell key={`cell-${idx}`} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          )
                        )}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #E2E8F0',
                          fontSize: '12px',
                        }}
                        formatter={(val) => [
                          `${val} ${hasCategoryRegs ? 'registration(s)' : 'event(s)'}`,
                          hasCategoryRegs ? 'Registrations' : 'Events',
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Registration Trend + Recent Registrations */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-6 lg:col-span-2">
              <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-slate-900">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                Registration Activity Trend
              </h2>
              <p className="text-xs text-slate-500">Confirmed registrations and check-ins grouped by date.</p>
              <div className="mt-5 h-64 w-full">
                {registrationTrend.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    No registration history yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={registrationTrend}>
                      <defs>
                        <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0284C7" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #E2E8F0',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Area
                        type="monotone"
                        dataKey="registrations"
                        name="Registrations"
                        stroke="#0284C7"
                        strokeWidth={2.5}
                        fill="url(#regGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="attended"
                        name="Attended"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        fill="url(#attGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Recent Registrations */}
            <div className="card p-6">
              <h2 className="text-base font-extrabold text-slate-900">Latest Registrations</h2>
              <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
                {(overview?.recentRegistrations || []).length === 0 ? (
                  <p className="text-sm text-slate-400">No registrations yet.</p>
                ) : (
                  (overview?.recentRegistrations || []).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">{r.student_name}</p>
                        <p className="truncate text-[11px] text-slate-500">{r.event_title}</p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {r.department_code} · {formatDateTime(r.registered_at)}
                        </p>
                      </div>
                      <StatusPill status={r.attendance_status} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Event-wise Registration Statistics Table */}
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-200/80 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Event-wise Registration Breakdown
                </h2>
                <p className="text-xs text-slate-500">
                  Detailed capacity, available seats, attendance, and registration status per event.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    className="input-field !py-1.5 !pl-8 text-xs sm:w-52"
                    placeholder="Filter events..."
                    value={eventStatSearch}
                    onChange={(e) => setEventStatSearch(e.target.value)}
                  />
                </div>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'upcoming', label: 'Upcoming' },
                  { id: 'open', label: 'Open' },
                  { id: 'full', label: 'Full' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEventStatFilter(f.id)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      eventStatFilter === f.id
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Registered / Capacity</th>
                    <th className="px-4 py-3.5">Available Seats</th>
                    <th className="px-4 py-3.5">Attended</th>
                    <th className="px-5 py-3.5 text-right">Capacity Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEventStats.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-400">
                        No events match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredEventStats.map((ev) => (
                      <tr key={ev.id} className="hover:bg-sky-50/50">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900">{ev.title}</p>
                          <p className="text-xs text-slate-500">
                            <span className="font-bold text-slate-700">{ev.department_code}</span> · {ev.category}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          <p className="font-semibold text-slate-800">{formatDate(ev.event_date)}</p>
                          <p className="capitalize text-slate-400">{ev.event_status}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="w-40">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                              <span>
                                {ev.registered_count} / {ev.max_capacity}
                              </span>
                              <span className="text-slate-400">{ev.fill_percentage}%</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                              <div
                                className={`h-full rounded-full ${
                                  ev.is_full || ev.fill_percentage >= 90
                                    ? 'bg-rose-500'
                                    : ev.fill_percentage >= 70
                                    ? 'bg-amber-500'
                                    : 'bg-blue-600'
                                }`}
                                style={{ width: `${ev.fill_percentage}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-extrabold tabular-nums">
                          <span className={ev.is_full ? 'text-rose-600' : 'text-emerald-700'}>
                            {ev.available_seats} seat{ev.available_seats === 1 ? '' : 's'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold tabular-nums text-slate-700">
                          {ev.attended_count}
                          {ev.cancelled_count > 0 && (
                            <span className="ml-1.5 text-[11px] font-medium text-rose-500">
                              ({ev.cancelled_count} canc.)
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {ev.event_status === 'completed' ? (
                            <StatusPill status="completed" />
                          ) : ev.event_status === 'cancelled' ? (
                            <StatusPill status="cancelled" />
                          ) : ev.is_full ? (
                            <StatusPill status="registration_full" label="Registration Full" />
                          ) : ev.fill_percentage >= 75 ? (
                            <StatusPill status="filling_fast" label="Filling Fast" />
                          ) : (
                            <StatusPill status="open" label="Seats Open" />
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pending Approvals Quick Box */}
          {pendingEvents.length > 0 && (
            <div className="card border-amber-200 bg-amber-50/40 p-6">
              <h2 className="text-base font-extrabold text-amber-950">
                Pending Event Approvals ({pendingEvents.length})
              </h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {pendingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4"
                  >
                    <div className="min-w-0">
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {ev.department_code} · {ev.category}
                      </span>
                      <p className="mt-1 truncate text-sm font-bold text-slate-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">
                        By {ev.coordinator_name} · {formatDate(ev.event_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApproval(ev.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproval(ev.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* EVENTS & APPROVALS TAB */}
      {tab === 'approvals' && (
        <div className="mt-7 card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Department / Host</th>
                  <th className="px-4 py-3.5">Date &amp; Fee</th>
                  <th className="px-4 py-3.5">Seats</th>
                  <th className="px-4 py-3.5">Approval</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{ev.title}</p>
                      <p className="text-xs text-slate-500">{ev.category} · {ev.mode}</p>
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <p className="font-bold text-slate-800">{ev.department_code}</p>
                      <p className="text-slate-500">{ev.coordinator_name}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <p className="font-semibold text-slate-800">{formatDate(ev.event_date)}</p>
                      <p>{formatCurrency(ev.entry_fee)}</p>
                    </td>
                    <td className="px-4 py-4 text-xs font-semibold text-slate-700">
                      <p className="tabular-nums">
                        {ev.registered_count} / {ev.max_capacity}
                      </p>
                      {ev.is_full ? (
                        <span className="mt-1 inline-flex rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Registration Full
                        </span>
                      ) : (
                        <p className="text-[11px] font-medium text-emerald-700">
                          {ev.available_seats ?? ev.seats_left} left
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill status={ev.approval_status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {ev.approval_status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleApproval(ev.id, 'approved')}
                            title="Approve"
                            className="rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        {ev.approval_status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleApproval(ev.id, 'rejected')}
                            title="Reject"
                            className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(ev)}
                          title={ev.is_featured ? 'Unfeature' : 'Feature on Home'}
                          className={`rounded-lg p-2 ${
                            ev.is_featured
                              ? 'bg-amber-100 text-amber-600'
                              : 'bg-slate-100 text-slate-400 hover:text-amber-500'
                          }`}
                        >
                          <Star className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEvent(ev);
                            setEventModalOpen(true);
                          }}
                          title="Edit"
                          className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev)}
                          title="Delete"
                          className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEPARTMENTS TAB */}
      {tab === 'departments' && (
        <div className="mt-7 space-y-5">
          <div className="flex justify-end">
            <button type="button" onClick={() => openDeptModal()} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Department
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <div key={d.id} className="card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                    style={{ backgroundColor: d.accent_color || '#4F46E5' }}
                  >
                    {d.code}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openDeptModal(d)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDept(d)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{d.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{d.description}</p>
                <p className="mt-3 text-xs font-medium text-slate-600">
                  HOD: <span className="font-bold text-slate-800">{d.hod_name || '—'}</span>
                </p>
                <div className="mt-3 flex gap-3 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
                  <span>{d.event_count} events</span>
                  <span>{d.coordinator_count} coordinators</span>
                  <span>{d.student_count} students</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* USERS & ROLES TAB */}
      {tab === 'users' && (
        <div className="mt-7 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                className="input-field pl-10"
                placeholder="Search name, email, or roll number..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>
            <select
              className="input-field sm:w-48"
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="coordinator">Coordinators</option>
              <option value="admin">Admins</option>
            </select>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-4 py-3.5">Roll / ID</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-5 py-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900">{u.full_name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {u.roll_number || '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                          value={u.department_id || ''}
                          onChange={(e) =>
                            handleUpdateUser(u, {
                              department_id: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                        >
                          <option value="">None</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.code}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold capitalize text-slate-800"
                          value={u.role}
                          onChange={(e) => handleUpdateUser(u, { role: e.target.value })}
                        >
                          <option value="student">Student</option>
                          <option value="coordinator">Coordinator</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={u.id === user?.id}
                          onClick={() => handleUpdateUser(u, { is_active: !u.is_active })}
                          className="disabled:opacity-50"
                        >
                          <StatusPill status={u.is_active ? 'approved' : 'cancelled'} label={u.is_active ? 'Active' : 'Disabled'} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CERTIFICATES REGISTRY */}
      {tab === 'certificates' && (
        <div className="mt-7 card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Certificate ID</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Type / Issued</th>
                  <th className="px-5 py-3.5 text-right">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-700">
                      {c.certificate_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{c.student_name}</p>
                      <p className="font-mono text-xs text-slate-500">{c.roll_number}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-slate-800">{c.event_title}</p>
                      <p className="text-slate-400">{c.department_code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="capitalize font-bold text-slate-700">{c.certificate_type}</span>
                      <p className="text-slate-400">{formatDate(c.issued_at)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <a
                        href={getCertificateDownloadUrl(c.certificate_code)}
                        className="btn-secondary !px-3 !py-1.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Event Form Modal */}
      <EventFormModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        onSaved={loadAll}
        event={editingEvent}
        departments={departments}
        user={user}
      />

      {/* Department Modal */}
      {deptFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#BFE0EE] bg-[#E8F3F8] p-6 text-[#0B2233] shadow-2xl">
            <h2 className="text-lg font-extrabold text-slate-900">
              {editingDept ? 'Edit Department' : 'Add College Department'}
            </h2>
            <form onSubmit={handleSaveDept} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label-text">Code *</label>
                  <input
                    type="text"
                    required
                    className="input-field font-mono uppercase"
                    placeholder="CSE"
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="col-span-2">
                  <label className="label-text">Accent Color</label>
                  <input
                    type="color"
                    className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 p-1"
                    value={deptForm.accent_color}
                    onChange={(e) => setDeptForm({ ...deptForm, accent_color: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Department Name *</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="Computer Science & Engineering"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Head of Department</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Dr. Vikram Deshmukh"
                  value={deptForm.hod_name}
                  onChange={(e) => setDeptForm({ ...deptForm, hod_name: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Description</label>
                <textarea
                  rows={2}
                  className="input-field"
                  value={deptForm.description}
                  onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setDeptFormOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingDept} className="btn-primary">
                  {savingDept && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
