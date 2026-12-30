import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { generateTicketCode, signQrToken, generateQrDataUrl } from '../utils/qr.js';

const router = Router();

const registerEventSchema = z.object({
  event_id: z.coerce.number().int().positive(),
  team_name: z.string().trim().max(120).optional().nullable(),
});

// Register logged-in student for an event (atomic transaction)
router.post('/', requireAuth, requireRole('student', 'admin', 'coordinator'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const data = registerEventSchema.parse(req.body);
    await conn.beginTransaction();

    const [eventRows] = await conn.execute(
      `SELECT e.*, d.code AS department_code
       FROM events e
       JOIN departments d ON d.id = e.department_id
       WHERE e.id = ?
       FOR UPDATE`,
      [data.event_id]
    );

    if (eventRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Event not found.' });
    }

    const event = eventRows[0];
    if (event.approval_status !== 'approved') {
      await conn.rollback();
      return res.status(400).json({ error: 'This event is not open for registration.' });
    }
    if (event.event_status === 'completed' || event.event_status === 'cancelled') {
      await conn.rollback();
      return res.status(400).json({ error: `This event is ${event.event_status}.` });
    }
    if (event.registration_open_date && new Date(event.registration_open_date) > new Date()) {
      await conn.rollback();
      return res.status(400).json({
        error: `Registration has not opened yet. It opens on ${new Date(
          event.registration_open_date
        ).toLocaleString('en-IN')}.`,
      });
    }
    if (event.registration_deadline && new Date(event.registration_deadline) < new Date()) {
      await conn.rollback();
      return res.status(400).json({ error: 'The registration deadline for this event has passed.' });
    }

    const [existingRows] = await conn.execute(
      'SELECT * FROM registrations WHERE event_id = ? AND student_id = ? LIMIT 1',
      [event.id, req.user.id]
    );

    if (existingRows.length > 0 && existingRows[0].status === 'confirmed') {
      await conn.rollback();
      return res.status(409).json({ error: 'You are already registered for this event.' });
    }

    const [capRows] = await conn.execute(
      "SELECT COUNT(*) AS cnt FROM registrations WHERE event_id = ? AND status = 'confirmed'",
      [event.id]
    );
    if (Number(capRows[0].cnt) >= Number(event.max_capacity)) {
      await conn.rollback();
      return res.status(409).json({
        error: 'Registration Full: This event has reached maximum capacity.',
        code: 'REGISTRATION_FULL',
      });
    }

    const paymentStatus = Number(event.entry_fee) > 0 ? 'paid' : 'free';

    let registrationId;
    let ticketCode;
    let qrToken;

    if (existingRows.length > 0 && existingRows[0].status === 'cancelled') {
      // Re-activate cancelled registration
      ticketCode = generateTicketCode(event.department_code);
      qrToken = signQrToken({ eventId: event.id, studentId: req.user.id, ticketCode });
      await conn.execute(
        `UPDATE registrations
         SET status = 'confirmed', ticket_code = ?, qr_token = ?, team_name = ?,
             payment_status = ?, attendance_status = 'absent', checked_in_at = NULL, checked_in_by = NULL,
             registered_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [ticketCode, qrToken, data.team_name || null, paymentStatus, existingRows[0].id]
      );
      registrationId = existingRows[0].id;
    } else {
      ticketCode = generateTicketCode(event.department_code);
      qrToken = signQrToken({ eventId: event.id, studentId: req.user.id, ticketCode });
      const [insertRes] = await conn.execute(
        `INSERT INTO registrations (event_id, student_id, ticket_code, qr_token, team_name, status, payment_status)
         VALUES (?, ?, ?, ?, ?, 'confirmed', ?)`,
        [event.id, req.user.id, ticketCode, qrToken, data.team_name || null, paymentStatus]
      );
      registrationId = insertRes.insertId;
    }

    await conn.commit();

    const qrDataUrl = await generateQrDataUrl(qrToken);
    res.status(201).json({
      message: 'Registration confirmed! Your QR pass is ready.',
      registration: {
        id: registrationId,
        event_id: event.id,
        event_title: event.title,
        ticket_code: ticketCode,
        qr_token: qrToken,
        qr_data_url: qrDataUrl,
        team_name: data.team_name || null,
        status: 'confirmed',
        payment_status: paymentStatus,
        attendance_status: 'absent',
      },
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// List all registered students (admin / coordinator)
router.get('/', requireAuth, requireRole('admin', 'coordinator'), async (req, res, next) => {
  try {
    const { event_id, department_id, status = 'confirmed', search = '' } = req.query;
    const conditions = [];
    const params = [];

    if (req.user.role === 'coordinator' && req.user.department_id) {
      conditions.push('(e.coordinator_id = ? OR e.department_id = ?)');
      params.push(req.user.id, req.user.department_id);
    }
    if (event_id && event_id !== 'all') {
      conditions.push('r.event_id = ?');
      params.push(Number(event_id));
    }
    if (department_id && department_id !== 'all') {
      conditions.push('e.department_id = ?');
      params.push(Number(department_id));
    }
    if (status && status !== 'all') {
      conditions.push('r.status = ?');
      params.push(status);
    }
    if (String(search).trim()) {
      const like = `%${String(search).trim()}%`;
      conditions.push(
        '(u.full_name LIKE ? OR u.email LIKE ? OR u.roll_number LIKE ? OR r.ticket_code LIKE ? OR e.title LIKE ?)'
      );
      params.push(like, like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await query(
      `SELECT r.id, r.event_id, r.ticket_code, r.team_name, r.status, r.payment_status,
              r.attendance_status, r.checked_in_at, r.registered_at,
              u.id AS student_id, u.full_name AS student_name, u.email AS student_email,
              u.roll_number, u.year_of_study, u.phone,
              sd.code AS student_department_code,
              e.title AS event_title, e.event_date,
              ed.code AS event_department_code,
              c.certificate_code, c.certificate_type
       FROM registrations r
       JOIN users u ON u.id = r.student_id
       LEFT JOIN departments sd ON sd.id = u.department_id
       JOIN events e ON e.id = r.event_id
       JOIN departments ed ON ed.id = e.department_id
       LEFT JOIN certificates c ON c.registration_id = r.id
       ${whereSql}
       ORDER BY r.registered_at DESC
       LIMIT 200`,
      params
    );

    res.json({ registrations: rows });
  } catch (err) {
    next(err);
  }
});

// My Registrations (logged-in user)
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT r.*,
              e.title AS event_title,
              e.slug AS event_slug,
              e.category,
              e.venue,
              e.mode,
              e.event_date,
              e.start_time,
              e.end_time,
              e.event_status,
              e.banner_theme,
              e.entry_fee,
              e.prize_pool,
              d.code AS department_code,
              d.name AS department_name,
              d.accent_color AS department_color,
              c.id AS certificate_id,
              c.certificate_code,
              c.certificate_type,
              c.issued_at AS certificate_issued_at
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       JOIN departments d ON d.id = e.department_id
       LEFT JOIN certificates c ON c.registration_id = r.id
       WHERE r.student_id = ?
       ORDER BY e.event_date DESC, r.registered_at DESC`,
      [req.user.id]
    );

    const enriched = await Promise.all(
      rows.map(async (row) => ({
        ...row,
        entry_fee: Number(row.entry_fee || 0),
        qr_data_url: row.status === 'confirmed' ? await generateQrDataUrl(row.qr_token) : null,
      }))
    );

    res.json({ registrations: enriched });
  } catch (err) {
    next(err);
  }
});

// Cancel my registration
router.patch('/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const rows = await query('SELECT * FROM registrations WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Registration not found.' });
    }
    const reg = rows[0];
    if (reg.student_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    if (reg.attendance_status === 'present') {
      return res.status(400).json({ error: 'Cannot cancel after attendance has been marked.' });
    }

    await query("UPDATE registrations SET status = 'cancelled' WHERE id = ?", [id]);
    res.json({ message: 'Registration cancelled.' });
  } catch (err) {
    next(err);
  }
});

// Event participants (coordinator / admin)
router.get('/event/:eventId', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const eventId = Number(req.params.eventId);
    const eventRows = await query('SELECT * FROM events WHERE id = ? LIMIT 1', [eventId]);
    if (eventRows.length === 0) return res.status(404).json({ error: 'Event not found.' });
    const event = eventRows[0];

    if (
      req.user.role === 'coordinator' &&
      event.coordinator_id !== req.user.id &&
      event.department_id !== req.user.department_id
    ) {
      return res.status(403).json({ error: 'You can only view participants for your department events.' });
    }

    const search = String(req.query.search || '').trim();
    const params = [eventId];
    let searchSql = '';
    if (search) {
      const like = `%${search}%`;
      searchSql = 'AND (u.full_name LIKE ? OR u.email LIKE ? OR u.roll_number LIKE ? OR r.ticket_code LIKE ?)';
      params.push(like, like, like, like);
    }

    const rows = await query(
      `SELECT r.id, r.ticket_code, r.team_name, r.status, r.payment_status,
              r.attendance_status, r.checked_in_at, r.registered_at,
              u.id AS student_id, u.full_name AS student_name, u.email AS student_email,
              u.roll_number, u.year_of_study, u.phone,
              sd.code AS student_department_code, sd.name AS student_department_name,
              c.id AS certificate_id, c.certificate_code, c.certificate_type, c.issued_at AS certificate_issued_at
       FROM registrations r
       JOIN users u ON u.id = r.student_id
       LEFT JOIN departments sd ON sd.id = u.department_id
       LEFT JOIN certificates c ON c.registration_id = r.id
       WHERE r.event_id = ? ${searchSql}
       ORDER BY r.registered_at DESC`,
      params
    );

    res.json({ participants: rows, event_title: event.title, event_id: event.id });
  } catch (err) {
    next(err);
  }
});

// CSV export for event participants
router.get('/event/:eventId/export', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const eventId = Number(req.params.eventId);
    const eventRows = await query('SELECT * FROM events WHERE id = ? LIMIT 1', [eventId]);
    if (eventRows.length === 0) return res.status(404).json({ error: 'Event not found.' });
    const event = eventRows[0];

    if (
      req.user.role === 'coordinator' &&
      event.coordinator_id !== req.user.id &&
      event.department_id !== req.user.department_id
    ) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const rows = await query(
      `SELECT r.ticket_code, u.full_name, u.roll_number, u.email, u.phone,
              sd.code AS dept, u.year_of_study, r.team_name, r.status,
              r.attendance_status, r.checked_in_at, c.certificate_code
       FROM registrations r
       JOIN users u ON u.id = r.student_id
       LEFT JOIN departments sd ON sd.id = u.department_id
       LEFT JOIN certificates c ON c.registration_id = r.id
       WHERE r.event_id = ?
       ORDER BY r.registered_at ASC`,
      [eventId]
    );

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      'Ticket Code',
      'Student Name',
      'Roll Number',
      'Email',
      'Phone',
      'Department',
      'Year',
      'Team',
      'Registration Status',
      'Attendance',
      'Checked In At',
      'Certificate Code',
    ];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.ticket_code,
          r.full_name,
          r.roll_number,
          r.email,
          r.phone,
          r.dept,
          r.year_of_study,
          r.team_name,
          r.status,
          r.attendance_status,
          r.checked_in_at,
          r.certificate_code,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="event-${eventId}-participants.csv"`);
    res.send(lines.join('\n'));
  } catch (err) {
    next(err);
  }
});

export default router;
