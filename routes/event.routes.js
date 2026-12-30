import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { query } from '../config/db.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const CATEGORIES = [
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

const eventSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(180),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(320),
  description: z.string().trim().min(20, 'Description must be at least 20 characters'),
  department_id: z.coerce.number().int().positive(),
  category: z.enum(CATEGORIES),
  venue: z.string().trim().min(3).max(160),
  mode: z.enum(['Offline', 'Online', 'Hybrid']).default('Offline'),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  start_time: z.string().min(4).max(8),
  end_time: z.string().min(4).max(8),
  registration_open_date: z.string().optional().nullable().or(z.literal('')),
  registration_deadline: z.string().min(10, 'Registration closing date is required'),
  max_capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(5000),
  entry_fee: z.coerce.number().min(0).max(50000).default(0),
  prize_pool: z.string().trim().max(120).optional().nullable(),
  team_size: z.string().trim().min(1).max(60).default('Individual'),
  banner_theme: z.enum(['indigo', 'violet', 'sky', 'emerald', 'amber', 'rose']).default('indigo'),
  banner_url: z.string().trim().max(500).optional().nullable(),
  registration_instructions: z.string().trim().max(2000).optional().nullable().or(z.literal('')),
  highlights: z.array(z.string().trim().min(1)).optional().default([]),
  rules: z.array(z.string().trim().min(1)).optional().default([]),
  certificate_prefix: z.string().trim().min(2).max(20).optional().default('CC'),
  is_featured: z.coerce.boolean().optional().default(false),
  event_status: z.enum(['upcoming', 'ongoing', 'completed', 'cancelled']).optional(),
});

function slugify(title) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 160);
  return `${base}-${crypto.randomBytes(2).toString('hex')}`;
}

function normalizeJsonArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatEvent(row) {
  const maxCapacity = Number(row.max_capacity || 0);
  const registeredCount = Number(row.registered_count || 0);
  const seatsLeft = Math.max(0, maxCapacity - registeredCount);
  const isFull = maxCapacity > 0 && registeredCount >= maxCapacity;
  const fillPct = maxCapacity > 0 ? Math.min(100, Math.round((registeredCount / maxCapacity) * 100)) : 0;

  return {
    ...row,
    entry_fee: Number(row.entry_fee || 0),
    is_featured: Boolean(row.is_featured),
    registered_count: registeredCount,
    attended_count: Number(row.attended_count || 0),
    certificates_count: Number(row.certificates_count || 0),
    seats_left: seatsLeft,
    available_seats: seatsLeft,
    fill_percentage: fillPct,
    is_full: isFull,
    capacity_status: isFull ? 'registration_full' : fillPct >= 75 ? 'filling_fast' : 'open',
    highlights: normalizeJsonArray(row.highlights_json),
    rules: normalizeJsonArray(row.rules_json),
    is_registered: Boolean(row.is_registered),
  };
}

function normalizeDateTimeForMysql(input) {
  if (!input) return input;
  const cleaned = input.replace('T', ' ').trim();
  if (cleaned.length === 16) return `${cleaned}:00`;
  return cleaned.slice(0, 19);
}

// Public stats summary for homepage hero
router.get('/meta/stats', async (_req, res, next) => {
  try {
    const [counts] = await query(
      `SELECT
         (SELECT COUNT(*) FROM events WHERE approval_status = 'approved') AS total_events,
         (SELECT COUNT(*) FROM events WHERE approval_status = 'approved' AND event_status = 'upcoming') AS upcoming_events,
         (SELECT COUNT(*) FROM departments) AS total_departments,
         (SELECT COUNT(*) FROM users WHERE role = 'student') AS total_students,
         (SELECT COUNT(*) FROM registrations WHERE status = 'confirmed') AS total_registrations,
         (SELECT COUNT(*) FROM certificates) AS total_certificates`
    );
    res.json({ stats: counts, categories: CATEGORIES });
  } catch (err) {
    next(err);
  }
});

// List events with filters
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      search = '',
      department_id,
      department,
      category,
      status,
      mode,
      featured,
      fee,
      approval_status,
      mine,
      sort = 'date_asc',
    } = req.query;

    const conditions = [];
    const params = [];

    const isPrivileged = req.user && (req.user.role === 'admin' || req.user.role === 'coordinator');

    if (mine === 'true' && req.user?.role === 'coordinator') {
      if (req.user.department_id) {
        conditions.push('(e.coordinator_id = ? OR e.department_id = ?)');
        params.push(req.user.id, req.user.department_id);
      } else {
        conditions.push('e.coordinator_id = ?');
        params.push(req.user.id);
      }
    } else if (isPrivileged && approval_status) {
      if (approval_status !== 'all') {
        conditions.push('e.approval_status = ?');
        params.push(approval_status);
      }
    } else if (!isPrivileged || !req.query.include_all) {
      conditions.push("e.approval_status = 'approved'");
    }

    if (search.trim()) {
      const like = `%${search.trim()}%`;
      conditions.push('(e.title LIKE ? OR e.summary LIKE ? OR e.venue LIKE ? OR d.name LIKE ? OR d.code LIKE ?)');
      params.push(like, like, like, like, like);
    }

    if (department_id && department_id !== 'all') {
      conditions.push('e.department_id = ?');
      params.push(Number(department_id));
    }

    if (department && department !== 'all') {
      conditions.push('d.code = ?');
      params.push(String(department).toUpperCase());
    }

    if (category && category !== 'all') {
      conditions.push('e.category = ?');
      params.push(category);
    }

    if (status && status !== 'all') {
      conditions.push('e.event_status = ?');
      params.push(status);
    }

    if (mode && mode !== 'all') {
      conditions.push('e.mode = ?');
      params.push(mode);
    }

    if (featured === 'true') {
      conditions.push('e.is_featured = 1');
    }

    if (fee === 'free') {
      conditions.push('e.entry_fee = 0');
    } else if (fee === 'paid') {
      conditions.push('e.entry_fee > 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'e.event_date ASC, e.start_time ASC';
    if (sort === 'date_desc') orderBy = 'e.event_date DESC, e.start_time DESC';
    else if (sort === 'popular') orderBy = 'registered_count DESC, e.event_date ASC';
    else if (sort === 'newest') orderBy = 'e.created_at DESC';

    const studentId = req.user ? req.user.id : 0;

    const rows = await query(
      `SELECT e.*,
              d.code AS department_code,
              d.name AS department_name,
              d.accent_color AS department_color,
              u.full_name AS coordinator_name,
              u.email AS coordinator_email,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS registered_count,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' AND r.attendance_status = 'present' THEN r.id END) AS attended_count,
              COUNT(DISTINCT c.id) AS certificates_count,
              MAX(CASE WHEN r.student_id = ? AND r.status = 'confirmed' THEN 1 ELSE 0 END) AS is_registered
       FROM events e
       JOIN departments d ON d.id = e.department_id
       JOIN users u ON u.id = e.coordinator_id
       LEFT JOIN registrations r ON r.event_id = e.id
       LEFT JOIN certificates c ON c.event_id = e.id
       ${whereClause}
       GROUP BY e.id
       ORDER BY ${orderBy}`,
      [studentId, ...params]
    );

    res.json({ events: rows.map(formatEvent) });
  } catch (err) {
    next(err);
  }
});

// Single event detail
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const idOrSlug = req.params.id;
    const isNumeric = /^\d+$/.test(idOrSlug);
    const studentId = req.user ? req.user.id : 0;

    const rows = await query(
      `SELECT e.*,
              d.code AS department_code,
              d.name AS department_name,
              d.accent_color AS department_color,
              u.full_name AS coordinator_name,
              u.email AS coordinator_email,
              u.phone AS coordinator_phone,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS registered_count,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' AND r.attendance_status = 'present' THEN r.id END) AS attended_count,
              COUNT(DISTINCT c.id) AS certificates_count,
              MAX(CASE WHEN r.student_id = ? AND r.status = 'confirmed' THEN 1 ELSE 0 END) AS is_registered
       FROM events e
       JOIN departments d ON d.id = e.department_id
       JOIN users u ON u.id = e.coordinator_id
       LEFT JOIN registrations r ON r.event_id = e.id
       LEFT JOIN certificates c ON c.event_id = e.id
       WHERE ${isNumeric ? 'e.id = ?' : 'e.slug = ?'}
       GROUP BY e.id
       LIMIT 1`,
      [studentId, isNumeric ? Number(idOrSlug) : idOrSlug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const eventRow = rows[0];
    if (eventRow.approval_status !== 'approved') {
      const canViewUnapproved =
        req.user &&
        (req.user.role === 'admin' ||
          (req.user.role === 'coordinator' &&
            (eventRow.coordinator_id === req.user.id ||
              eventRow.department_id === req.user.department_id)));
      if (!canViewUnapproved) {
        return res.status(404).json({ error: 'Event not found.' });
      }
    }

    let myRegistration = null;
    if (req.user) {
      const regRows = await query(
        `SELECT r.*, c.certificate_code, c.certificate_type, c.issued_at AS certificate_issued_at
         FROM registrations r
         LEFT JOIN certificates c ON c.registration_id = r.id
         WHERE r.event_id = ? AND r.student_id = ? AND r.status = 'confirmed'
         LIMIT 1`,
        [eventRow.id, req.user.id]
      );
      myRegistration = regRows[0] || null;
    }

    res.json({
      event: formatEvent(eventRow),
      my_registration: myRegistration,
    });
  } catch (err) {
    next(err);
  }
});

// Create event (coordinator / organizer or admin)
router.post('/', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const data = eventSchema.parse(req.body);
    const departmentId = data.department_id || req.user.department_id;
    if (!departmentId) {
      return res.status(400).json({ error: 'Please select a department.' });
    }

    const openDate = data.registration_open_date
      ? normalizeDateTimeForMysql(data.registration_open_date)
      : null;
    const closeDate = normalizeDateTimeForMysql(data.registration_deadline);
    if (openDate && closeDate && new Date(openDate) > new Date(closeDate)) {
      return res.status(400).json({
        error: 'Registration closing date must be after the opening date.',
      });
    }

    // Admin events are auto-approved; coordinator events go to pending review
    const approvalStatus = req.user.role === 'admin' ? 'approved' : 'pending';
    const slug = slugify(data.title);

    const result = await query(
      `INSERT INTO events (
         title, slug, summary, description, department_id, coordinator_id,
         category, venue, mode, event_date, start_time, end_time,
         registration_open_date, registration_deadline, max_capacity, entry_fee, prize_pool, team_size,
         banner_theme, banner_url, registration_instructions, highlights_json, rules_json,
         approval_status, event_status, is_featured, certificate_prefix
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.title,
        slug,
        data.summary,
        data.description,
        departmentId,
        req.user.id,
        data.category,
        data.venue,
        data.mode,
        data.event_date,
        data.start_time.length === 5 ? `${data.start_time}:00` : data.start_time,
        data.end_time.length === 5 ? `${data.end_time}:00` : data.end_time,
        openDate,
        closeDate,
        data.max_capacity,
        data.entry_fee,
        data.prize_pool || null,
        data.team_size,
        data.banner_theme,
        data.banner_url || null,
        data.registration_instructions || null,
        JSON.stringify(data.highlights || []),
        JSON.stringify(data.rules || []),
        approvalStatus,
        data.event_status || 'upcoming',
        req.user.role === 'admin' && data.is_featured ? 1 : 0,
        data.certificate_prefix.toUpperCase(),
      ]
    );

    const [created] = await query(
      `SELECT e.*, d.code AS department_code, d.name AS department_name, u.full_name AS coordinator_name
       FROM events e
       JOIN departments d ON d.id = e.department_id
       JOIN users u ON u.id = e.coordinator_id
       WHERE e.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      message:
        approvalStatus === 'approved'
          ? 'Event published and live!'
          : 'Event submitted for admin approval.',
      event: formatEvent(created),
    });
  } catch (err) {
    next(err);
  }
});

// Update event
router.put('/:id', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existingRows = await query('SELECT * FROM events WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }
    const existing = existingRows[0];

    if (
      req.user.role === 'coordinator' &&
      existing.coordinator_id !== req.user.id &&
      existing.department_id !== req.user.department_id
    ) {
      return res.status(403).json({ error: 'You can only edit events from your department.' });
    }

    const data = eventSchema.parse(req.body);
    const departmentId = data.department_id || existing.department_id;

    // Prevent lowering capacity below existing confirmed registrations
    const [capRow] = await query(
      "SELECT COUNT(*) AS cnt FROM registrations WHERE event_id = ? AND status = 'confirmed'",
      [id]
    );
    const currentConfirmed = Number(capRow?.cnt || 0);
    if (data.max_capacity < currentConfirmed) {
      return res.status(400).json({
        error: `Max capacity cannot be less than the current confirmed registrations (${currentConfirmed}).`,
      });
    }

    const openDate = data.registration_open_date
      ? normalizeDateTimeForMysql(data.registration_open_date)
      : null;
    const closeDate = normalizeDateTimeForMysql(data.registration_deadline);
    if (openDate && closeDate && new Date(openDate) > new Date(closeDate)) {
      return res.status(400).json({
        error: 'Registration closing date must be after the opening date.',
      });
    }

    await query(
      `UPDATE events SET
         title = ?, summary = ?, description = ?, department_id = ?, category = ?,
         venue = ?, mode = ?, event_date = ?, start_time = ?, end_time = ?,
         registration_open_date = ?, registration_deadline = ?, max_capacity = ?, entry_fee = ?, prize_pool = ?,
         team_size = ?, banner_theme = ?, banner_url = ?, registration_instructions = ?, highlights_json = ?, rules_json = ?,
         event_status = ?, is_featured = ?, certificate_prefix = ?
       WHERE id = ?`,
      [
        data.title,
        data.summary,
        data.description,
        departmentId,
        data.category,
        data.venue,
        data.mode,
        data.event_date,
        data.start_time.length === 5 ? `${data.start_time}:00` : data.start_time,
        data.end_time.length === 5 ? `${data.end_time}:00` : data.end_time,
        openDate,
        closeDate,
        data.max_capacity,
        data.entry_fee,
        data.prize_pool || null,
        data.team_size,
        data.banner_theme,
        data.banner_url || null,
        data.registration_instructions || null,
        JSON.stringify(data.highlights || []),
        JSON.stringify(data.rules || []),
        data.event_status || existing.event_status,
        req.user.role === 'admin' ? (data.is_featured ? 1 : 0) : existing.is_featured,
        data.certificate_prefix.toUpperCase(),
        id,
      ]
    );

    const [updated] = await query(
      `SELECT e.*, d.code AS department_code, d.name AS department_name, u.full_name AS coordinator_name
       FROM events e
       JOIN departments d ON d.id = e.department_id
       JOIN users u ON u.id = e.coordinator_id
       WHERE e.id = ?`,
      [id]
    );

    res.json({ message: 'Event updated successfully.', event: formatEvent(updated) });
  } catch (err) {
    next(err);
  }
});

// Admin approve / reject event
router.patch('/:id/approval', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      approval_status: z.enum(['approved', 'rejected', 'pending']),
      rejection_reason: z.string().trim().max(255).optional().nullable(),
      is_featured: z.boolean().optional(),
    });
    const data = schema.parse(req.body);

    const result = await query(
      `UPDATE events
       SET approval_status = ?,
           rejection_reason = ?,
           is_featured = COALESCE(?, is_featured)
       WHERE id = ?`,
      [
        data.approval_status,
        data.approval_status === 'rejected' ? data.rejection_reason || null : null,
        data.is_featured === undefined ? null : data.is_featured ? 1 : 0,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    res.json({ message: `Event marked as ${data.approval_status}.` });
  } catch (err) {
    next(err);
  }
});

// Mark event status (coordinator own / admin)
router.patch('/:id/status', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { event_status } = z
      .object({ event_status: z.enum(['upcoming', 'ongoing', 'completed', 'cancelled']) })
      .parse(req.body);

    const existingRows = await query('SELECT * FROM events WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) return res.status(404).json({ error: 'Event not found.' });
    const existing = existingRows[0];

    if (
      req.user.role === 'coordinator' &&
      existing.coordinator_id !== req.user.id &&
      existing.department_id !== req.user.department_id
    ) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    await query('UPDATE events SET event_status = ? WHERE id = ?', [event_status, id]);
    res.json({ message: `Event status updated to ${event_status}.` });
  } catch (err) {
    next(err);
  }
});

// Delete event
router.delete('/:id', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existingRows = await query('SELECT * FROM events WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }
    const existing = existingRows[0];

    if (
      req.user.role === 'coordinator' &&
      existing.coordinator_id !== req.user.id &&
      existing.department_id !== req.user.department_id
    ) {
      return res.status(403).json({ error: 'You can only delete events from your department.' });
    }

    await query('DELETE FROM events WHERE id = ?', [id]);
    res.json({ message: 'Event deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
