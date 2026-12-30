import { useState, useEffect, useCallback, useRef } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  QrCode,
  Award,
  Plus,
  Edit3,
  Trash2,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Camera,
  CameraOff,
  Loader2,
  Send,
  ExternalLink,
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import toast from 'react-hot-toast';
import { api, getApiError, getCertificateDownloadUrl, getParticipantsCsvUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDateTime, formatTime } from '../lib/utils';
import StatusPill from '../components/StatusPill';
import EventFormModal from '../components/EventFormModal';
import { PageLoader, EmptyState } from '../components/LoadingState';

export default function CoordinatorDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState(null);
  const [events, setEvents] = useState([]);
  const [departments, setDepartments] = useState([]);

  // Event modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  // Selected event for participants / scanner / certificates
  const [selectedEventId, setSelectedEventId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [participantSearch, setParticipantSearch] = useState('');
  const [attendanceStats, setAttendanceStats] = useState({ total_registered: 0, total_present: 0, total_absent: 0 });
  const [scanLogs, setScanLogs] = useState([]);

  // QR Scanner state
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [scanBusy, setScanBusy] = useState(false);
  const qrRef = useRef(null);
  const lastScanRef = useRef({ code: '', ts: 0 });

  // Bulk cert
  const [bulkCertType, setBulkCertType] = useState('participation');
  const [issuingBulk, setIssuingBulk] = useState(false);

  const loadBase = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, evRes, deptRes] = await Promise.all([
        api.get('/dashboard/coordinator/overview'),
        api.get(`/events?${user?.role === 'admin' ? 'include_all=true' : 'mine=true'}&sort=date_desc`),
        api.get('/departments'),
      ]);
      setOverview(ovRes.data);
      const evList = evRes.data.events || [];
      setEvents(evList);
      setDepartments(deptRes.data.departments || []);
      setSelectedEventId((prev) => prev || (evList[0]?.id ? String(evList[0].id) : ''));
    } catch (err) {
      toast.error(getApiError(err, 'Failed to load coordinator dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  const loadEventOperationalData = useCallback(async (evId) => {
    if (!evId) return;
    try {
      const [pRes, aRes] = await Promise.all([
        api.get(`/registrations/event/${evId}${participantSearch.trim() ? `?search=${encodeURIComponent(participantSearch.trim())}` : ''}`),
        api.get(`/attendance/event/${evId}`),
      ]);
      setParticipants(pRes.data.participants || []);
      setAttendanceStats(aRes.data.stats || { total_registered: 0, total_present: 0, total_absent: 0 });
      setScanLogs(aRes.data.logs || []);
    } catch (err) {
      toast.error(getApiError(err, 'Could not load event attendees.'));
    }
  }, [participantSearch]);

  useEffect(() => {
    if (selectedEventId && (tab === 'participants' || tab === 'scanner' || tab === 'certificates')) {
      loadEventOperationalData(selectedEventId);
    }
  }, [selectedEventId, tab, loadEventOperationalData]);

  // Stop camera cleanly when leaving scanner tab or unmounting
  const stopCamera = useCallback(async () => {
    if (qrRef.current) {
      try {
        if (qrRef.current.isScanning) {
          await qrRef.current.stop();
        }
        await qrRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      qrRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    if (tab !== 'scanner') {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [tab, stopCamera]);

  const submitScan = useCallback(
    async (code, method = 'qr_camera') => {
      if (!selectedEventId) {
        toast.error('Select an event first.');
        return;
      }
      const clean = String(code || '').trim();
      if (!clean) return;

      // Throttle identical rapid scans from camera
      const now = Date.now();
      if (method === 'qr_camera' && lastScanRef.current.code === clean && now - lastScanRef.current.ts < 3500) {
        return;
      }
      lastScanRef.current = { code: clean, ts: now };

      setScanBusy(true);
      try {
        const { data } = await api.post('/attendance/scan', {
          event_id: Number(selectedEventId),
          code: clean,
          method,
        });
        setScanResult({
          ok: data.status === 'checked_in',
          status: data.status,
          message: data.message,
          participant: data.participant,
        });
        if (data.status === 'checked_in') {
          toast.success(data.message);
        } else {
          toast(data.message, { icon: '⚠️' });
        }
        setManualCode('');
        await loadEventOperationalData(selectedEventId);
      } catch (err) {
        const msg = getApiError(err, 'Invalid QR code.');
        setScanResult({
          ok: false,
          status: err?.response?.data?.status || 'error',
          message: msg,
          participant: err?.response?.data?.participant || null,
        });
        toast.error(msg);
      } finally {
        setScanBusy(false);
      }
    },
    [selectedEventId, loadEventOperationalData]
  );

  const startCamera = async () => {
    if (!selectedEventId) {
      toast.error('Please select an event before starting the scanner.');
      return;
    }
    try {
      const instance = new Html5Qrcode('qr-reader');
      qrRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          submitScan(decodedText, 'qr_camera');
        },
        () => {}
      );
      setScanning(true);
    } catch {
      toast.error('Unable to access camera. Check permissions or use manual ticket code entry.');
      setScanning(false);
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}" and all its registrations?`)) return;
    try {
      await api.delete(`/events/${ev.id}`);
      toast.success('Event deleted.');
      loadBase();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleToggleAttendance = async (p) => {
    const next = p.attendance_status === 'present' ? 'absent' : 'present';
    try {
      await api.patch(`/attendance/manual/${p.id}`, { attendance_status: next });
      toast.success(`Marked ${p.student_name} as ${next}.`);
      loadEventOperationalData(selectedEventId);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleIssueSingleCert = async (p, certType = 'participation') => {
    try {
      const { data } = await api.post(`/certificates/issue/${p.id}`, {
        certificate_type: certType,
      });
      toast.success(data.message);
      loadEventOperationalData(selectedEventId);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleBulkIssue = async () => {
    if (!selectedEventId) return;
    setIssuingBulk(true);
    try {
      const { data } = await api.post('/certificates/issue-bulk', {
        event_id: Number(selectedEventId),
        certificate_type: bulkCertType,
      });
      toast.success(data.message);
      loadEventOperationalData(selectedEventId);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setIssuingBulk(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedEventId) return;
    try {
      const token = localStorage.getItem('cc_token');
      const res = await fetch(getParticipantsCsvUrl(selectedEventId), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `event-${selectedEventId}-participants.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download CSV.');
    }
  };

  if (loading) return <PageLoader label="Loading Coordinator Dashboard..." />;

  const kpis = overview?.kpis || {};
  const navTabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'events', label: 'My Events', icon: Calendar },
    { id: 'scanner', label: 'QR Attendance', icon: QrCode },
    { id: 'participants', label: 'Participants', icon: Users },
    { id: 'certificates', label: 'Certificates', icon: Award },
  ];

  const selectedEvent = events.find((e) => String(e.id) === String(selectedEventId));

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
                Department Coordinator {user?.department_code ? `· ${user.department_code}` : ''}
              </p>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Coordinator Dashboard
              </h1>
              <p className="mt-1.5 text-sm text-sky-100/85">
                Publish department technical events, scan QR attendance, view students, and issue certificates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingEvent(null);
                setModalOpen(true);
              }}
              className="btn-primary w-fit px-5 py-2.5"
            >
              <Plus className="h-4 w-4" /> Publish New Event
            </button>
          </div>
        </div>
      </section>

      <div className="relative z-20 mx-auto -mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Sub Navigation Tabs */}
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
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="mt-7 space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Department Events', value: kpis.total_events || 0, sub: `${kpis.pending_events || 0} pending review`, icon: Calendar },
              { label: 'Total Registrations', value: kpis.total_registrations || 0, sub: 'Confirmed student seats', icon: Users },
              { label: 'Verified Check-Ins', value: kpis.total_present || 0, sub: 'Scanned via QR / code', icon: QrCode },
              { label: 'Certificates Issued', value: kpis.total_certificates || 0, sub: 'Ready for PDF download', icon: Award },
            ].map((item) => (
              <div key={item.label} className="stat-card group">
                <div className="stat-icon group-hover:scale-105">
                  <item.icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-3xl font-extrabold tabular-nums text-[#07192F]">
                  {item.value}
                </p>
                <p className="text-xs font-extrabold text-[#173D5C]">{item.label}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#466A82]">{item.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Event Fill Rates */}
            <div className="card p-6 lg:col-span-2">
              <h2 className="text-base font-extrabold text-slate-900">Event Capacity &amp; Attendance</h2>
              <div className="mt-5 space-y-4">
                {(overview?.eventStats || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No events yet. Publish your first technical event!</p>
                ) : (
                  (overview?.eventStats || []).map((ev) => {
                    const pct = Math.min(100, Math.round((Number(ev.registered_count) / Math.max(1, Number(ev.max_capacity))) * 100));
                    return (
                      <div key={ev.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{ev.title}</p>
                            <p className="text-xs text-slate-500">{formatDate(ev.event_date)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusPill status={ev.approval_status} />
                            <StatusPill status={ev.event_status} />
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs font-semibold text-slate-600">
                          <span>{ev.registered_count} / {ev.max_capacity} registered ({pct}%)</span>
                          <span className="text-emerald-700">{ev.present_count} attended</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Recent Check-ins */}
            <div className="card p-6">
              <h2 className="text-base font-extrabold text-slate-900">Recent QR Scans</h2>
              <div className="mt-4 space-y-3">
                {(overview?.recentScans || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No attendance scans recorded yet.</p>
                ) : (
                  (overview?.recentScans || []).map((log) => (
                    <div key={log.id} className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 last:border-0">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">{log.student_name}</p>
                        <p className="truncate text-[11px] text-slate-500">{log.event_title}</p>
                        <p className="text-[10px] text-slate-400">{formatDateTime(log.scanned_at)}</p>
                      </div>
                      <StatusPill status={log.result} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EVENTS TAB */}
      {tab === 'events' && (
        <div className="mt-7">
          {events.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No department events published yet"
              description="Create your first hackathon, workshop, or coding contest."
              action={
                <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
                  <Plus className="h-4 w-4" /> Publish Event
                </button>
              }
            />
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Event</th>
                      <th className="px-4 py-3.5">Date &amp; Time</th>
                      <th className="px-4 py-3.5">Seats</th>
                      <th className="px-4 py-3.5">Approval</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-900">{ev.title}</p>
                          <p className="text-xs text-slate-500">
                            {ev.department_code} · {ev.category} · {ev.venue}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600">
                          <p className="font-semibold text-slate-800">{formatDate(ev.event_date)}</p>
                          <p>{formatTime(ev.start_time)}</p>
                        </td>
                        <td className="px-4 py-4 text-xs">
                          <p className="font-bold text-slate-900">{ev.registered_count} / {ev.max_capacity}</p>
                          <p className="text-emerald-600">{ev.attended_count} attended</p>
                        </td>
                        <td className="px-4 py-4">
                          <StatusPill status={ev.approval_status} />
                        </td>
                        <td className="px-4 py-4">
                          <StatusPill status={ev.event_status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEventId(String(ev.id));
                                setTab('participants');
                              }}
                              title="View Registered Students"
                              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
                            >
                              <Users className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEventId(String(ev.id));
                                setTab('scanner');
                              }}
                              title="Open QR Scanner"
                              className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                            >
                              <QrCode className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEvent(ev);
                                setModalOpen(true);
                              }}
                              title="Edit Event"
                              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev)}
                              title="Delete Event"
                              className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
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
        </div>
      )}

      {/* Event Selector shared across Scanner / Participants / Certificates */}
      {(tab === 'scanner' || tab === 'participants' || tab === 'certificates') && (
        <div className="card mt-7 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <label className="label-text !mb-1">Active Event Workspace</label>
            <select
              className="input-field max-w-xl font-semibold"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({formatDate(ev.event_date)})
                </option>
              ))}
            </select>
          </div>
          {selectedEvent && (
            <div className="flex gap-3 text-xs">
              <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-center">
                <p className="text-lg font-extrabold tabular-nums text-slate-900">{attendanceStats.total_registered}</p>
                <p className="font-semibold text-slate-500">Registered</p>
              </div>
              <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-center">
                <p className="text-lg font-extrabold tabular-nums text-emerald-700">{attendanceStats.total_present}</p>
                <p className="font-semibold text-emerald-600">Present</p>
              </div>
              <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-center">
                <p className="text-lg font-extrabold tabular-nums text-amber-700">{attendanceStats.total_absent}</p>
                <p className="font-semibold text-amber-600">Remaining</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* QR ATTENDANCE SCANNER TAB */}
      {tab === 'scanner' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">QR Code Scanner</h2>
                <p className="text-xs text-slate-500">Scan student QR pass using device camera.</p>
              </div>
              {!scanning ? (
                <button type="button" onClick={startCamera} className="btn-primary !py-2">
                  <Camera className="h-4 w-4" /> Start Camera
                </button>
              ) : (
                <button type="button" onClick={stopCamera} className="btn-danger !py-2">
                  <CameraOff className="h-4 w-4" /> Stop
                </button>
              )}
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
              <div id="qr-reader" className="min-h-[260px] w-full" />
              {!scanning && (
                <div className="flex flex-col items-center justify-center px-4 pb-10 pt-2 text-center text-slate-400">
                  <QrCode className="h-10 w-10 text-slate-600" />
                  <p className="mt-2 text-xs">Click &ldquo;Start Camera&rdquo; to scan live QR tickets.</p>
                </div>
              )}
            </div>

            {/* Manual Fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitScan(manualCode, 'manual_code');
              }}
              className="mt-5 border-t border-slate-100 pt-5"
            >
              <label className="label-text">Manual Ticket Code or QR Token</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="input-field font-mono uppercase"
                  placeholder="e.g. CC-CSE-101A2B"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                />
                <button type="submit" disabled={scanBusy} className="btn-primary shrink-0">
                  {scanBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Check In
                </button>
              </div>
            </form>

            {/* Instant Feedback Banner */}
            {scanResult && (
              <div
                className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 ${
                  scanResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : scanResult.status === 'already_checked_in'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                {scanResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                ) : scanResult.status === 'already_checked_in' ? (
                  <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
                ) : (
                  <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
                )}
                <div>
                  <p className="text-sm font-extrabold">{scanResult.message}</p>
                  {scanResult.participant && (
                    <p className="mt-0.5 text-xs opacity-80">
                      {scanResult.participant.student_name} ·{' '}
                      {scanResult.participant.roll_number || scanResult.participant.ticket_code} ·{' '}
                      {scanResult.participant.department_code}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Live Check-in Audit Log */}
          <div className="card p-6">
            <h2 className="text-lg font-extrabold text-slate-900">Live Check-In Feed</h2>
            <p className="text-xs text-slate-500">Latest scan verification attempts for this event.</p>
            <div className="mt-4 max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
              {scanLogs.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  No scans recorded yet for this event.
                </p>
              ) : (
                scanLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{log.student_name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {log.roll_number || log.ticket_code} · {log.scan_method.replace('_', ' ')}
                      </p>
                      <p className="text-[10px] text-slate-400">{formatDateTime(log.scanned_at)}</p>
                    </div>
                    <StatusPill status={log.result} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PARTICIPANTS TAB */}
      {tab === 'participants' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                className="input-field pl-10"
                placeholder="Search student name, roll number, ticket..."
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
              />
            </div>
            <button type="button" onClick={handleExportCsv} className="btn-secondary">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-4 py-3.5">Ticket / Team</th>
                    <th className="px-4 py-3.5">Dept &amp; Year</th>
                    <th className="px-4 py-3.5">Attendance</th>
                    <th className="px-5 py-3.5 text-right">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-400">
                        No participants registered yet.
                      </td>
                    </tr>
                  ) : (
                    participants.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900">{p.student_name}</p>
                          <p className="text-xs text-slate-500">{p.student_email}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <p className="font-mono font-bold text-slate-800">{p.ticket_code}</p>
                          <p className="text-slate-500">{p.team_name || 'Individual'}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {p.student_department_code || '—'} · Yr {p.year_of_study || '—'}
                          <p className="font-mono text-[11px] text-slate-400">{p.roll_number}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleAttendance(p)}
                            disabled={p.status === 'cancelled'}
                            className="transition hover:opacity-80 disabled:opacity-40"
                            title="Click to toggle attendance"
                          >
                            <StatusPill
                              status={p.status === 'cancelled' ? 'cancelled' : p.attendance_status}
                            />
                          </button>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {p.certificate_code ? (
                            <a
                              href={getCertificateDownloadUrl(p.certificate_code)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Download className="h-3.5 w-3.5" /> {p.certificate_code}
                            </a>
                          ) : p.attendance_status === 'present' ? (
                            <button
                              type="button"
                              onClick={() => handleIssueSingleCert(p)}
                              className="btn-secondary !px-3 !py-1.5 text-xs"
                            >
                              <Award className="h-3.5 w-3.5" /> Issue PDF
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Requires check-in</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CERTIFICATES TAB */}
      {tab === 'certificates' && (
        <div className="mt-6 space-y-6">
          <div className="card flex flex-col gap-4 border-blue-200 bg-gradient-to-r from-[#0B1F3A] to-blue-800 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-white">Bulk Certificate Generation</h2>
              <p className="text-xs text-blue-100/90">
                Automatically issue verifiable PDF certificates with QR codes to every checked-in
                participant who doesn&apos;t have one yet.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                className="input-field !w-auto font-semibold text-[#0B1F3A]"
                value={bulkCertType}
                onChange={(e) => setBulkCertType(e.target.value)}
              >
                <option value="participation">Participation</option>
                <option value="merit">Merit</option>
                <option value="winner">Winner / Excellence</option>
              </select>
              <button
                type="button"
                disabled={issuingBulk}
                onClick={handleBulkIssue}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0B1F3A] shadow-sm transition hover:bg-blue-50 disabled:opacity-60"
              >
                {issuingBulk ? <Loader2 className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />}
                Generate All Certificates
              </button>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-4 py-3.5">Certificate ID</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5">Issued</th>
                    <th className="px-5 py-3.5 text-right">PDF &amp; Verify</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.filter((p) => p.attendance_status === 'present').length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-400">
                        No students have checked in for this event yet.
                      </td>
                    </tr>
                  ) : (
                    participants
                      .filter((p) => p.attendance_status === 'present')
                      .map((p) => (
                        <tr key={p.id}>
                          <td className="px-5 py-3.5">
                            <p className="font-bold text-slate-900">{p.student_name}</p>
                            <p className="font-mono text-xs text-slate-500">{p.roll_number}</p>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-indigo-700">
                            {p.certificate_code || 'Not issued yet'}
                          </td>
                          <td className="px-4 py-3.5">
                            {p.certificate_type ? (
                              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold capitalize text-indigo-700">
                                {p.certificate_type}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-500">
                            {p.certificate_issued_at ? formatDate(p.certificate_issued_at) : '—'}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {p.certificate_code ? (
                              <div className="inline-flex items-center gap-2">
                                <a
                                  href={`/verify/${p.certificate_code}`}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-indigo-600"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" /> Verify
                                </a>
                                <a
                                  href={getCertificateDownloadUrl(p.certificate_code)}
                                  className="btn-primary !px-3 !py-1.5 text-xs"
                                >
                                  <Download className="h-3.5 w-3.5" /> PDF
                                </a>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleIssueSingleCert(p, bulkCertType)}
                                className="btn-secondary !px-3 !py-1.5 text-xs"
                              >
                                Issue Now
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <EventFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadBase}
        event={editingEvent}
        departments={departments}
        user={user}
      />
      </div>
    </div>
  );
}
