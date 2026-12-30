import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { verifyQrToken } from '../utils/qr.js';

const router = Router();

const scanSchema = z.object({
  event_id: z.coerce.number().int().positive(),
  code: z.string().trim().min(3, 'Please provide a valid QR token or ticket code'),
  method: z.enum(['qr_camera', 'manual_code']).optional().default('qr_camera'),
});

// Verify QR / Ticket Code and mark attendance
router.post('/scan', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const data = scanSchema.parse(req.body);
    const eventRows = await query('SELECT * FROM events WHERE id = ? LIMIT 1', [data.event_id]);
    if (eventRows.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }
    const event = eventRows[0];

    if (
      req.user.role === 'coordinator' &&
      event.coordinator_id !== req.user.id &&
      event.department_id !== req.user.department_id
    ) {
      return res.status(403).json({
        error: 'You can only mark attendance for events belonging to your department.',
      });
    }

    const rawCode = data.code.trim();
    const verified = verifyQrToken(rawCode);

    let regRows;
    let scanMethod = data.method;

    if (verified) {
      if (verified.eventId !== event.id) {
        return res.status(400).json({
          status: 'invalid_event',
          error: 'This QR pass belongs to a different event.',
        });
      }
      regRows = await query(
        `SELECT r.*, u.full_name AS student_name, u.roll_number, u.email AS student_email,
                d.code AS student_department_code
         FROM registrations r
         JOIN users u ON u.id = r.student_id
         LEFT JOIN departments d ON d.id = u.department_id
         WHERE r.qr_token = ? AND r.event_id = ?
         LIMIT 1`,
        [verified.qrToken, event.id]
      );
    } else {
      // Fallback: match manual ticket code
      scanMethod = 'manual_code';
      regRows = await query(
        `SELECT r.*, u.full_name AS student_name, u.roll_number, u.email AS student_email,
                d.code AS student_department_code
         FROM registrations r
         JOIN users u ON u.id = r.student_id
         LEFT JOIN departments d ON d.id = u.department_id
         WHERE UPPER(r.ticket_code) = UPPER(?) AND r.event_id = ?
         LIMIT 1`,
        [rawCode, event.id]
      );
    }

    if (regRows.length === 0) {
      return res.status(404).json({
        status: 'not_found',
        error: 'No valid registration found for this QR code or ticket ID in the selected event.',
      });
    }

    const reg = regRows[0];

    if (reg.status === 'cancelled') {
      await query(
        `INSERT INTO attendance_logs (registration_id, event_id, student_id, scanned_by, scan_method, result, notes)
         VALUES (?, ?, ?, ?, ?, 'cancelled', 'Attempted scan on cancelled ticket')`,
        [reg.id, event.id, reg.student_id, req.user.id, scanMethod]
      );
      return res.status(400).json({
        status: 'cancelled',
        error: `Registration for ${reg.student_name} was cancelled.`,
        participant: {
          registration_id: reg.id,
          ticket_code: reg.ticket_code,
          student_name: reg.student_name,
          roll_number: reg.roll_number,
          department_code: reg.student_department_code,
        },
      });
    }

    if (reg.attendance_status === 'present') {
      await query(
        `INSERT INTO attendance_logs (registration_id, event_id, student_id, scanned_by, scan_method, result, notes)
         VALUES (?, ?, ?, ?, ?, 'already_checked_in', 'Duplicate scan attempt')`,
        [reg.id, event.id, reg.student_id, req.user.id, scanMethod]
      );
      return res.status(200).json({
        status: 'already_checked_in',
        message: `${reg.student_name} (${reg.roll_number || reg.ticket_code}) was already checked in.`,
        participant: {
          registration_id: reg.id,
          ticket_code: reg.ticket_code,
          student_name: reg.student_name,
          roll_number: reg.roll_number,
          department_code: reg.student_department_code,
          checked_in_at: reg.checked_in_at,
        },
      });
    }

    await query(
      `UPDATE registrations
       SET attendance_status = 'present', checked_in_at = NOW(), checked_in_by = ?
       WHERE id = ?`,
      [req.user.id, reg.id]
    );

    await query(
      `INSERT INTO attendance_logs (registration_id, event_id, student_id, scanned_by, scan_method, result, notes)
       VALUES (?, ?, ?, ?, ?, 'checked_in', 'Verified check-in')`,
      [reg.id, event.id, reg.student_id, req.user.id, scanMethod]
    );

    const [stats] = await query(
      `SELECT
         COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS total_registered,
         COUNT(CASE WHEN status = 'confirmed' AND attendance_status = 'present' THEN 1 END) AS total_present
       FROM registrations
       WHERE event_id = ?`,
      [event.id]
    );

    res.json({
      status: 'checked_in',
      message: `Check-in verified for ${reg.student_name}!`,
      participant: {
        registration_id: reg.id,
        ticket_code: reg.ticket_code,
        student_name: reg.student_name,
        roll_number: reg.roll_number,
        department_code: reg.student_department_code,
        team_name: reg.team_name,
        checked_in_at: new Date().toISOString(),
      },
      stats: {
        total_registered: Number(stats.total_registered || 0),
        total_present: Number(stats.total_present || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Attendance stats and recent scan logs for an event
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
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const [stats] = await query(
      `SELECT
         COUNT(CASE WHEN status = 'confirmed' THEN 1 END) AS total_registered,
         COUNT(CASE WHEN status = 'confirmed' AND attendance_status = 'present' THEN 1 END) AS total_present,
         COUNT(CASE WHEN status = 'confirmed' AND attendance_status = 'absent' THEN 1 END) AS total_absent
       FROM registrations
       WHERE event_id = ?`,
      [eventId]
    );

    const logs = await query(
      `SELECT l.id, l.scan_method, l.result, l.notes, l.scanned_at,
              r.ticket_code,
              u.full_name AS student_name, u.roll_number,
              sd.code AS student_department_code,
              s.full_name AS scanned_by_name
       FROM attendance_logs l
       JOIN registrations r ON r.id = l.registration_id
       JOIN users u ON u.id = l.student_id
       LEFT JOIN departments sd ON sd.id = u.department_id
       JOIN users s ON s.id = l.scanned_by
       WHERE l.event_id = ?
       ORDER BY l.scanned_at DESC
       LIMIT 40`,
      [eventId]
    );

    res.json({
      stats: {
        total_registered: Number(stats.total_registered || 0),
        total_present: Number(stats.total_present || 0),
        total_absent: Number(stats.total_absent || 0),
      },
      logs,
    });
  } catch (err) {
    next(err);
  }
});

// Toggle manual attendance directly from participants table
router.patch('/manual/:registrationId', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const registrationId = Number(req.params.registrationId);
    const { attendance_status } = z
      .object({ attendance_status: z.enum(['present', 'absent']) })
      .parse(req.body);

    const rows = await query(
      `SELECT r.*, e.coordinator_id, e.department_id
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       WHERE r.id = ? LIMIT 1`,
      [registrationId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Registration not found.' });
    const reg = rows[0];

    if (
      req.user.role === 'coordinator' &&
      reg.coordinator_id !== req.user.id &&
      reg.department_id !== req.user.department_id
    ) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    await query(
      `UPDATE registrations
       SET attendance_status = ?,
           checked_in_at = CASE WHEN ? = 'present' THEN NOW() ELSE NULL END,
           checked_in_by = CASE WHEN ? = 'present' THEN ? ELSE NULL END
       WHERE id = ?`,
      [attendance_status, attendance_status, attendance_status, req.user.id, registrationId]
    );

    if (attendance_status === 'present') {
      await query(
        `INSERT INTO attendance_logs (registration_id, event_id, student_id, scanned_by, scan_method, result, notes)
         VALUES (?, ?, ?, ?, 'manual_code', 'checked_in', 'Marked present manually by staff')`,
        [reg.id, reg.event_id, reg.student_id, req.user.id]
      );
    }

    res.json({ message: `Attendance marked as ${attendance_status}.` });
  } catch (err) {
    next(err);
  }
});

export default router;
