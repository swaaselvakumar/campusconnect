import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const departmentSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(500).optional().nullable(),
  hod_name: z.string().trim().max(120).optional().nullable(),
  accent_color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#4F46E5'),
});

router.get('/', async (_req, res, next) => {
  try {
    const rows = await query(
      `SELECT d.*,
              COUNT(DISTINCT CASE WHEN e.approval_status = 'approved' THEN e.id END) AS event_count,
              COUNT(DISTINCT CASE WHEN e.approval_status = 'approved' AND e.event_status = 'upcoming' THEN e.id END) AS upcoming_count,
              COUNT(DISTINCT CASE WHEN u.role = 'coordinator' THEN u.id END) AS coordinator_count,
              COUNT(DISTINCT CASE WHEN u.role = 'student' THEN u.id END) AS student_count
       FROM departments d
       LEFT JOIN events e ON e.department_id = d.id
       LEFT JOIN users u ON u.department_id = d.id
       GROUP BY d.id
       ORDER BY d.name ASC`
    );
    res.json({ departments: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const data = departmentSchema.parse(req.body);
    const code = data.code.toUpperCase();
    const result = await query(
      `INSERT INTO departments (code, name, description, hod_name, accent_color)
       VALUES (?, ?, ?, ?, ?)`,
      [code, data.name, data.description || null, data.hod_name || null, data.accent_color]
    );
    const [created] = await query('SELECT * FROM departments WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Department created.', department: created });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = departmentSchema.parse(req.body);
    const code = data.code.toUpperCase();
    const result = await query(
      `UPDATE departments
       SET code = ?, name = ?, description = ?, hod_name = ?, accent_color = ?
       WHERE id = ?`,
      [code, data.name, data.description || null, data.hod_name || null, data.accent_color, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Department not found.' });
    }
    const [updated] = await query('SELECT * FROM departments WHERE id = ?', [id]);
    res.json({ message: 'Department updated.', department: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const events = await query('SELECT COUNT(*) AS cnt FROM events WHERE department_id = ?', [id]);
    if (events[0].cnt > 0) {
      return res.status(400).json({
        error: 'Cannot delete a department that still has associated events.',
      });
    }
    const result = await query('DELETE FROM departments WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Department not found.' });
    }
    res.json({ message: 'Department deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
