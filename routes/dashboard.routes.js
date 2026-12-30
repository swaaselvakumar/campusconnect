import { Router } from 'express';
import { z } from 'zod';
import { query, getDatabaseDriver } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Admin Overview Analytics
router.get('/admin/overview', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const [kpis] = await query(
      `SELECT
         (SELECT COUNT(*) FROM events) AS total_events,
         (SELECT COUNT(*) FROM events WHERE approval_status = 'approved') AS approved_events,
         (SELECT COUNT(*) FROM events WHERE approval_status = 'pending') AS pending_approvals,
         (SELECT COUNT(*) FROM events WHERE approval_status = 'approved' AND event_status = 'upcoming') AS upcoming_events,
         (SELECT COUNT(*) FROM departments) AS total_departments,
         (SELECT COUNT(*) FROM users WHERE role = 'student') AS total_students,
         (SELECT COUNT(DISTINCT r.student_id) FROM registrations r JOIN users u ON u.id = r.student_id WHERE r.status = 'confirmed' AND u.role = 'student') AS active_registered_students,
         (SELECT COUNT(*) FROM users WHERE role = 'coordinator') AS total_coordinators,
         (SELECT COUNT(*) FROM registrations WHERE status = 'confirmed') AS total_registrations,
         (SELECT COUNT(*) FROM registrations WHERE status = 'cancelled') AS total_cancelled,
         (SELECT COUNT(*) FROM registrations WHERE status = 'confirmed' AND attendance_status = 'present') AS total_attended,
         (SELECT COUNT(*) FROM certificates) AS total_certificates`
    );

    const byEventRaw = await query(
      `SELECT e.id, e.title, e.slug, e.category, e.event_date, e.event_status,
              e.approval_status, e.max_capacity, e.venue, e.entry_fee,
              d.code AS department_code, d.name AS department_name, d.accent_color AS department_color,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS registered_count,
              COUNT(DISTINCT CASE WHEN r.status = 'cancelled' THEN r.id END) AS cancelled_count,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' AND r.attendance_status = 'present' THEN r.id END) AS attended_count
       FROM events e
       JOIN departments d ON d.id = e.department_id
       LEFT JOIN registrations r ON r.event_id = e.id
       GROUP BY e.id
       ORDER BY registered_count DESC, e.event_date ASC`
    );

    const byEvent = byEventRaw.map((ev) => {
      const maxCap = Number(ev.max_capacity || 0);
      const regCount = Number(ev.registered_count || 0);
      const attCount = Number(ev.attended_count || 0);
      const cancCount = Number(ev.cancelled_count || 0);
      const availableSeats = Math.max(0, maxCap - regCount);
      const fillPct = maxCap > 0 ? Math.min(100, Math.round((regCount / maxCap) * 100)) : 0;
      const isFull = maxCap > 0 && regCount >= maxCap;
      const shortTitle = ev.title.length > 22 ? `${ev.title.slice(0, 20)}…` : ev.title;
      return {
        ...ev,
        entry_fee: Number(ev.entry_fee || 0),
        max_capacity: maxCap,
        registered_count: regCount,
        cancelled_count: cancCount,
        attended_count: attCount,
        available_seats: availableSeats,
        fill_percentage: fillPct,
        is_full: isFull,
        short_title: shortTitle,
      };
    });

    const upcomingApproved = byEvent.filter(
      (ev) => ev.approval_status === 'approved' && ev.event_status === 'upcoming'
    );
    const fullEventsCount = upcomingApproved.filter((ev) => ev.is_full).length;
    const totalCapacity = upcomingApproved.reduce((sum, ev) => sum + ev.max_capacity, 0);
    const totalAvailableSeats = upcomingApproved.reduce((sum, ev) => sum + ev.available_seats, 0);

    const registrationTrendRaw = await query(
      `SELECT SUBSTR(registered_at, 1, 10) AS reg_date,
              COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS registrations,
              COUNT(CASE WHEN status = 'confirmed' AND attendance_status = 'present' THEN 1 END) AS attended
       FROM registrations
       GROUP BY SUBSTR(registered_at, 1, 10)
       ORDER BY reg_date ASC`
    );

    const registrationTrend = registrationTrendRaw.map((row) => ({
      date: row.reg_date,
      registrations: Number(row.registrations || 0),
      attended: Number(row.attended || 0),
    }));

    const byDepartment = await query(
      `SELECT d.id, d.code, d.name, d.accent_color,
              COUNT(DISTINCT e.id) AS events_count,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS registrations_count,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' AND r.attendance_status = 'present' THEN r.id END) AS attended_count
       FROM departments d
       LEFT JOIN events e ON e.department_id = d.id AND e.approval_status = 'approved'
       LEFT JOIN registrations r ON r.event_id = e.id
       GROUP BY d.id
       ORDER BY registrations_count DESC, d.code ASC`
    );

    const byCategory = await query(
      `SELECT e.category, COUNT(DISTINCT e.id) AS events_count,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS registrations_count
       FROM events e
       LEFT JOIN registrations r ON r.event_id = e.id
       WHERE e.approval_status = 'approved'
       GROUP BY e.category
       ORDER BY registrations_count DESC`
    );

    const pendingEvents = await query(
      `SELECT e.id, e.title, e.category, e.event_date, e.venue, e.max_capacity,
              e.entry_fee, e.created_at,
              d.code AS department_code, d.name AS department_name,
              u.full_name AS coordinator_name, u.email AS coordinator_email
       FROM events e
       JOIN departments d ON d.id = e.department_id
       JOIN users u ON u.id = e.coordinator_id
       WHERE e.approval_status = 'pending'
       ORDER BY e.created_at DESC`
    );

    const recentRegistrations = await query(
      `SELECT r.id, r.ticket_code, r.attendance_status, r.registered_at,
              u.full_name AS student_name, u.roll_number,
              e.title AS event_title,
              d.code AS department_code
       FROM registrations r
       JOIN users u ON u.id = r.student_id
       JOIN events e ON e.id = r.event_id
       JOIN departments d ON d.id = e.department_id
       WHERE r.status = 'confirmed'
       ORDER BY r.registered_at DESC
       LIMIT 10`
    );

    res.json({
      driver: getDatabaseDriver(),
      kpis: {
        ...kpis,
        full_events: fullEventsCount,
        total_capacity: totalCapacity,
        total_available_seats: totalAvailableSeats,
      },
      byDepartment,
      byCategory,
      byEvent,
      registrationTrend,
      pendingEvents,
      recentRegistrations,
    });
  } catch (err) {
    next(err);
  }
});

// Admin User Management List
router.get('/admin/users', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const role = String(req.query.role || 'all');

    const conditions = [];
    const params = [];

    if (search) {
      const like = `%${search}%`;
      conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.roll_number LIKE ?)');
      params.push(like, like, like);
    }
    if (role !== 'all') {
      conditions.push('u.role = ?');
      params.push(role);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const users = await query(
      `SELECT u.id, u.full_name, u.email, u.role, u.department_id, u.roll_number,
              u.year_of_study, u.phone, u.is_active, u.created_at,
              d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       ${whereSql}
       ORDER BY FIELD(u.role, 'admin', 'coordinator', 'student'), u.created_at DESC`,
      params
    );

    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// Admin Update User Role / Department / Active status
router.patch('/admin/users/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      role: z.enum(['student', 'coordinator', 'admin']).optional(),
      department_id: z.coerce.number().int().positive().nullable().optional(),
      is_active: z.boolean().optional(),
    });
    const data = schema.parse(req.body);

    const existing = await query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'User not found.' });

    if (id === req.user.id && data.is_active === false) {
      return res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
    }

    await query(
      `UPDATE users
       SET role = COALESCE(?, role),
           department_id = ?,
           is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [
        data.role ?? null,
        data.department_id === undefined ? existing[0].department_id : data.department_id,
        data.is_active === undefined ? null : data.is_active ? 1 : 0,
        id,
      ]
    );

    res.json({ message: 'User updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// Admin recent issued certificates
router.get('/admin/certificates', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT c.id, c.certificate_code, c.certificate_type, c.issued_at,
              u.full_name AS student_name, u.roll_number,
              e.title AS event_title,
              d.code AS department_code
       FROM certificates c
       JOIN users u ON u.id = c.student_id
       JOIN events e ON e.id = c.event_id
       JOIN departments d ON d.id = e.department_id
       ORDER BY c.issued_at DESC
       LIMIT 100`
    );
    res.json({ certificates: rows });
  } catch (err) {
    next(err);
  }
});

// Coordinator Overview Analytics
router.get('/coordinator/overview', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const deptFilter = req.user.role === 'coordinator' && req.user.department_id;
    const whereSql = deptFilter ? 'WHERE (e.coordinator_id = ? OR e.department_id = ?)' : '';
    const params = deptFilter ? [req.user.id, req.user.department_id] : [];

    const [kpis] = await query(
      `SELECT
         COUNT(DISTINCT e.id) AS total_events,
         COUNT(DISTINCT CASE WHEN e.approval_status = 'pending' THEN e.id END) AS pending_events,
         COUNT(DISTINCT CASE WHEN e.approval_status = 'approved' THEN e.id END) AS approved_events,
         COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS total_registrations,
         COUNT(DISTINCT CASE WHEN r.status = 'confirmed' AND r.attendance_status = 'present' THEN r.id END) AS total_present,
         COUNT(DISTINCT c.id) AS total_certificates
       FROM events e
       LEFT JOIN registrations r ON r.event_id = e.id
       LEFT JOIN certificates c ON c.event_id = e.id
       ${whereSql}`,
      params
    );

    const recentScans = await query(
      `SELECT l.id, l.scan_method, l.result, l.scanned_at,
              u.full_name AS student_name, u.roll_number,
              e.title AS event_title
       FROM attendance_logs l
       JOIN events e ON e.id = l.event_id
       JOIN users u ON u.id = l.student_id
       ${whereSql}
       ORDER BY l.scanned_at DESC
       LIMIT 12`,
      params
    );

    const eventStats = await query(
      `SELECT e.id, e.title, e.max_capacity, e.event_date, e.approval_status, e.event_status,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS registered_count,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' AND r.attendance_status = 'present' THEN r.id END) AS present_count
       FROM events e
       LEFT JOIN registrations r ON r.event_id = e.id
       ${whereSql}
       GROUP BY e.id
       ORDER BY e.event_date DESC
       LIMIT 8`,
      params
    );

    res.json({ kpis, recentScans, eventStats });
  } catch (err) {
    next(err);
  }
});

export default router;
