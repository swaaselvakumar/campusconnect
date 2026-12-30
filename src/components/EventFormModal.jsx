import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiError } from '../lib/api';
import { EVENT_CATEGORIES } from '../lib/utils';

const defaultForm = {
  title: '',
  summary: '',
  description: '',
  department_id: '',
  category: 'Workshop',
  venue: '',
  mode: 'Offline',
  event_date: '',
  start_time: '09:30',
  end_time: '16:00',
  registration_open_date: '',
  registration_deadline: '',
  max_capacity: 100,
  entry_fee: 0,
  prize_pool: '',
  team_size: 'Individual',
  banner_theme: 'indigo',
  certificate_prefix: 'CC',
  is_featured: false,
  event_status: 'upcoming',
  registration_instructions: '',
  highlights_text: '',
  rules_text: '',
};

export default function EventFormModal({
  open,
  onClose,
  onSaved,
  event,
  departments = [],
  user,
}) {
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (event) {
      setForm({
        title: event.title || '',
        summary: event.summary || '',
        description: event.description || '',
        department_id: event.department_id || '',
        category: event.category || 'Workshop',
        venue: event.venue || '',
        mode: event.mode || 'Offline',
        event_date: event.event_date ? String(event.event_date).slice(0, 10) : '',
        start_time: event.start_time ? String(event.start_time).slice(0, 5) : '09:30',
        end_time: event.end_time ? String(event.end_time).slice(0, 5) : '16:00',
        registration_open_date: event.registration_open_date
          ? String(event.registration_open_date).replace(' ', 'T').slice(0, 16)
          : '',
        registration_deadline: event.registration_deadline
          ? String(event.registration_deadline).replace(' ', 'T').slice(0, 16)
          : '',
        max_capacity: event.max_capacity || 100,
        entry_fee: event.entry_fee || 0,
        prize_pool: event.prize_pool || '',
        team_size: event.team_size || 'Individual',
        banner_theme: event.banner_theme || 'indigo',
        certificate_prefix: event.certificate_prefix || 'CC',
        is_featured: Boolean(event.is_featured),
        event_status: event.event_status || 'upcoming',
        registration_instructions: event.registration_instructions || '',
        highlights_text: (event.highlights || []).join('\n'),
        rules_text: (event.rules || []).join('\n'),
      });
    } else {
      const today = new Date();
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 10);
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 8);
      setForm({
        ...defaultForm,
        department_id:
          user?.role === 'coordinator' && user?.department_id
            ? user.department_id
            : departments[0]?.id || '',
        event_date: nextWeek.toISOString().slice(0, 10),
        registration_open_date: `${today.toISOString().slice(0, 10)}T09:00`,
        registration_deadline: `${deadline.toISOString().slice(0, 10)}T23:59`,
      });
    }
  }, [open, event, departments, user]);

  if (!open) return null;

  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      form.registration_open_date &&
      form.registration_deadline &&
      new Date(form.registration_open_date) > new Date(form.registration_deadline)
    ) {
      toast.error('Registration closing date must be after the opening date.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        department_id: Number(form.department_id),
        max_capacity: Number(form.max_capacity),
        entry_fee: Number(form.entry_fee || 0),
        registration_open_date: form.registration_open_date || null,
        registration_instructions: form.registration_instructions.trim() || null,
        highlights: form.highlights_text
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        rules: form.rules_text
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (event) {
        await api.put(`/events/${event.id}`, payload);
        toast.success('Event updated!');
      } else {
        const { data } = await api.post('/events', payload);
        toast.success(data.message || 'Event created!');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getApiError(err, 'Failed to save event.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#BFE0EE] bg-[#E8F3F8] text-[#0B2233] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C4DFEB] bg-[#163A50] px-6 py-4 text-white">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              {event ? 'Edit Technical Event' : 'Publish New Technical Event'}
            </h2>
            <p className="text-xs text-sky-200/80">
              {user?.role === 'admin'
                ? 'Admin-published events are immediately live for students.'
                : 'Submitted events go live after quick admin approval.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-sky-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Event Title *</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Cloud-Native Microservices Workshop 2026"
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Short Summary *</label>
              <input
                type="text"
                required
                maxLength={320}
                className="input-field"
                placeholder="One or two punchy sentences shown on event cards"
                value={form.summary}
                onChange={(e) => setField('summary', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Department *</label>
              <select
                required
                className="input-field"
                value={form.department_id}
                onChange={(e) => setField('department_id', e.target.value)}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Category *</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setField('category', e.target.value)}
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Venue *</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Seminar Hall B, Block C"
                value={form.venue}
                onChange={(e) => setField('venue', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Mode</label>
              <select
                className="input-field"
                value={form.mode}
                onChange={(e) => setField('mode', e.target.value)}
              >
                <option value="Offline">Offline</option>
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label className="label-text">Event Date *</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.event_date}
                onChange={(e) => setField('event_date', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Start Time *</label>
                <input
                  type="time"
                  required
                  className="input-field"
                  value={form.start_time}
                  onChange={(e) => setField('start_time', e.target.value)}
                />
              </div>
              <div>
                <label className="label-text">End Time *</label>
                <input
                  type="time"
                  required
                  className="input-field"
                  value={form.end_time}
                  onChange={(e) => setField('end_time', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label-text">Registration Opening Date</label>
              <input
                type="datetime-local"
                className="input-field"
                value={form.registration_open_date}
                onChange={(e) => setField('registration_open_date', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Registration Closing Date *</label>
              <input
                type="datetime-local"
                required
                className="input-field"
                value={form.registration_deadline}
                onChange={(e) => setField('registration_deadline', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Max Capacity *</label>
                <input
                  type="number"
                  min={event?.registered_count > 0 ? event.registered_count : 1}
                  max={5000}
                  required
                  className="input-field"
                  value={form.max_capacity}
                  onChange={(e) => setField('max_capacity', e.target.value)}
                />
                {event?.registered_count > 0 && (
                  <p className="mt-1 text-[11px] font-medium text-slate-500">
                    Min {event.registered_count} (already registered)
                  </p>
                )}
              </div>
              <div>
                <label className="label-text">Entry Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  className="input-field"
                  value={form.entry_fee}
                  onChange={(e) => setField('entry_fee', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label-text">Team Size</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Individual or 2–4 Members"
                value={form.team_size}
                onChange={(e) => setField('team_size', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Prize Pool / Perks</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. ₹25,000 + Swag"
                value={form.prize_pool}
                onChange={(e) => setField('prize_pool', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Banner Color Theme</label>
              <select
                className="input-field"
                value={form.banner_theme}
                onChange={(e) => setField('banner_theme', e.target.value)}
              >
                <option value="indigo">Royal Indigo</option>
                <option value="violet">Deep Violet</option>
                <option value="sky">Electric Sky</option>
                <option value="emerald">Emerald Teal</option>
                <option value="amber">Solar Amber</option>
                <option value="rose">Crimson Rose</option>
              </select>
            </div>

            <div>
              <label className="label-text">Certificate ID Prefix</label>
              <input
                type="text"
                maxLength={12}
                className="input-field font-mono uppercase"
                placeholder="e.g. HA26"
                value={form.certificate_prefix}
                onChange={(e) => setField('certificate_prefix', e.target.value.toUpperCase())}
              />
            </div>

            {event && (
              <div>
                <label className="label-text">Event Lifecycle Status</label>
                <select
                  className="input-field"
                  value={form.event_status}
                  onChange={(e) => setField('event_status', e.target.value)}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            )}

            {user?.role === 'admin' && (
              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={form.is_featured}
                    onChange={(e) => setField('is_featured', e.target.checked)}
                  />
                  Feature on Home Page
                </label>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="label-text">Full Description *</label>
              <textarea
                rows={4}
                required
                className="input-field"
                placeholder="Detailed agenda, prerequisites, mentor details, and what students will learn..."
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Registration Instructions</label>
              <textarea
                rows={3}
                className="input-field"
                placeholder="Instructions shown to students before registering (e.g. bring college ID, team registration steps, pre-installed tools)..."
                value={form.registration_instructions}
                onChange={(e) => setField('registration_instructions', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Key Highlights (one per line)</label>
              <textarea
                rows={3}
                className="input-field"
                placeholder="Live mentorship&#10;Verified certificate&#10;Hands-on lab kits"
                value={form.highlights_text}
                onChange={(e) => setField('highlights_text', e.target.value)}
              />
            </div>

            <div>
              <label className="label-text">Rules &amp; Eligibility (one per line)</label>
              <textarea
                rows={3}
                className="input-field"
                placeholder="Bring college ID & QR pass&#10;Mandatory attendance scan"
                value={form.rules_text}
                onChange={(e) => setField('rules_text', e.target.value)}
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {event ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
