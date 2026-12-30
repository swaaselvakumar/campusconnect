import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { generateCertificateCode } from '../utils/qr.js';
import { buildCertificatePdfStream } from '../utils/certificate.js';

const router = Router();

// Public verification endpoint by certificate code
router.get('/verify/:code', async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const rows = await query(
      `SELECT c.certificate_code, c.certificate_type, c.issued_at,
              u.full_name AS student_name, u.roll_number,
              sd.name AS student_department,
              e.title AS event_title, e.category AS event_category,
              e.event_date, e.venue AS event_venue,
              hd.name AS host_department, hd.code AS host_department_code,
              coord.full_name AS coordinator_name
       FROM certificates c
       JOIN users u ON u.id = c.student_id
       LEFT JOIN departments sd ON sd.id = u.department_id
       JOIN events e ON e.id = c.event_id
       JOIN departments hd ON hd.id = e.department_id
       JOIN users coord ON coord.id = e.coordinator_id
       WHERE UPPER(c.certificate_code) = ?
       LIMIT 1`,
      [code]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        valid: false,
        error: 'Certificate not found. Please check the Certificate ID and try again.',
      });
    }

    res.json({ valid: true, certificate: rows[0] });
  } catch (err) {
    next(err);
  }
});

// My issued certificates
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT c.*, e.title AS event_title, e.category, e.event_date, e.venue,
              d.name AS department_name, d.code AS department_code, d.accent_color
       FROM certificates c
       JOIN events e ON e.id = c.event_id
       JOIN departments d ON d.id = e.department_id
       WHERE c.student_id = ?
       ORDER BY c.issued_at DESC`,
      [req.user.id]
    );
    res.json({ certificates: rows });
  } catch (err) {
    next(err);
  }
});

// Bulk issue certificates for all attended participants of an event
router.post('/issue-bulk', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const { event_id, certificate_type } = z
      .object({
        event_id: z.coerce.number().int().positive(),
        certificate_type: z.enum(['participation', 'merit', 'winner']).default('participation'),
      })
      .parse(req.body);

    const eventRows = await query('SELECT * FROM events WHERE id = ? LIMIT 1', [event_id]);
    if (eventRows.length === 0) return res.status(404).json({ error: 'Event not found.' });
    const event = eventRows[0];

    if (
      req.user.role === 'coordinator' &&
      event.coordinator_id !== req.user.id &&
      event.department_id !== req.user.department_id
    ) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const eligible = await query(
      `SELECT r.id AS registration_id, r.student_id
       FROM registrations r
       LEFT JOIN certificates c ON c.registration_id = r.id
       WHERE r.event_id = ?
         AND r.status = 'confirmed'
         AND r.attendance_status = 'present'
         AND c.id IS NULL`,
      [event_id]
    );

    const year = new Date(event.event_date).getFullYear() || new Date().getFullYear();
    let issuedCount = 0;

    for (const row of eligible) {
      const code = generateCertificateCode(event.certificate_prefix || 'CC', year);
      await query(
        `INSERT INTO certificates (certificate_code, registration_id, event_id, student_id, issued_by, certificate_type)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [code, row.registration_id, event_id, row.student_id, req.user.id, certificate_type]
      );
      issuedCount += 1;
    }

    res.json({
      message:
        issuedCount > 0
          ? `Successfully issued ${issuedCount} new certificate(s)!`
          : 'All attended participants already have certificates issued.',
      issued_count: issuedCount,
    });
  } catch (err) {
    next(err);
  }
});

// Issue single certificate for a registration
router.post('/issue/:registrationId', requireAuth, requireRole('coordinator', 'admin'), async (req, res, next) => {
  try {
    const registrationId = Number(req.params.registrationId);
    const { certificate_type } = z
      .object({ certificate_type: z.enum(['participation', 'merit', 'winner']).default('participation') })
      .parse(req.body || {});

    const rows = await query(
      `SELECT r.*, e.coordinator_id, e.department_id, e.certificate_prefix, e.event_date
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

    if (reg.attendance_status !== 'present') {
      return res.status(400).json({
        error: 'Certificate can only be issued after student attendance is marked present.',
      });
    }

    const existing = await query('SELECT * FROM certificates WHERE registration_id = ? LIMIT 1', [
      registrationId,
    ]);
    if (existing.length > 0) {
      await query('UPDATE certificates SET certificate_type = ? WHERE id = ?', [
        certificate_type,
        existing[0].id,
      ]);
      const [updated] = await query('SELECT * FROM certificates WHERE id = ?', [existing[0].id]);
      return res.json({ message: 'Certificate updated.', certificate: updated });
    }

    const year = new Date(reg.event_date).getFullYear() || new Date().getFullYear();
    const code = generateCertificateCode(reg.certificate_prefix || 'CC', year);
    const result = await query(
      `INSERT INTO certificates (certificate_code, registration_id, event_id, student_id, issued_by, certificate_type)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [code, registrationId, reg.event_id, reg.student_id, req.user.id, certificate_type]
    );
    const [created] = await query('SELECT * FROM certificates WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Certificate issued!', certificate: created });
  } catch (err) {
    next(err);
  }
});

// Download certificate PDF by certificate code (authorized student, coordinator, admin, or public verified download)
router.get('/download/:code', async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const rows = await query(
      `SELECT c.certificate_code, c.certificate_type, c.issued_at,
              u.full_name AS student_name, u.roll_number,
              sd.name AS student_department,
              e.title AS event_title, e.category AS event_category,
              e.event_date, e.venue AS event_venue,
              hd.name AS host_department,
              coord.full_name AS coordinator_name
       FROM certificates c
       JOIN users u ON u.id = c.student_id
       LEFT JOIN departments sd ON sd.id = u.department_id
       JOIN events e ON e.id = c.event_id
       JOIN departments hd ON hd.id = e.department_id
       JOIN users coord ON coord.id = e.coordinator_id
       WHERE UPPER(c.certificate_code) = ?
       LIMIT 1`,
      [code]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Certificate not found.' });
    }

    const cert = rows[0];
    await buildCertificatePdfStream(res, {
      certificateCode: cert.certificate_code,
      certificateType: cert.certificate_type,
      studentName: cert.student_name,
      rollNumber: cert.roll_number,
      studentDepartment: cert.student_department,
      eventTitle: cert.event_title,
      eventCategory: cert.event_category,
      eventDate: cert.event_date,
      eventVenue: cert.event_venue,
      hostDepartment: cert.host_department,
      coordinatorName: cert.coordinator_name,
      issuedAt: cert.issued_at,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
