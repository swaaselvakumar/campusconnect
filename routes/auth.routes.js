import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../config/db.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(160),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  department_id: z.coerce.number().int().positive('Please select your department'),
  roll_number: z.string().trim().min(3, 'Roll number is required').max(40),
  year_of_study: z.coerce.number().int().min(1).max(5),
  phone: z.string().trim().max(25).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  department_id: z.coerce.number().int().positive().nullable().optional(),
  roll_number: z.string().trim().max(40).nullable().optional(),
  year_of_study: z.coerce.number().int().min(1).max(5).nullable().optional(),
  phone: z.string().trim().max(25).nullable().optional(),
});

const passwordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(6, 'New password must be at least 6 characters').max(128),
});

function sanitizeUser(row) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    department_id: row.department_id,
    department_code: row.department_code || null,
    department_name: row.department_name || null,
    roll_number: row.roll_number,
    year_of_study: row.year_of_study,
    phone: row.phone,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase();
    const rollNumber = data.roll_number.toUpperCase();

    const existingEmail = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existingEmail.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const existingRoll = await query('SELECT id FROM users WHERE roll_number = ? LIMIT 1', [
      rollNumber,
    ]);
    if (existingRoll.length > 0) {
      return res.status(409).json({ error: 'This roll number is already registered.' });
    }

    const deptRows = await query('SELECT id FROM departments WHERE id = ? LIMIT 1', [
      data.department_id,
    ]);
    if (deptRows.length === 0) {
      return res.status(400).json({ error: 'Selected department does not exist.' });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const result = await query(
      `INSERT INTO users (full_name, email, password_hash, role, department_id, roll_number, year_of_study, phone)
       VALUES (?, ?, ?, 'student', ?, ?, ?, ?)`,
      [
        data.full_name,
        email,
        passwordHash,
        data.department_id,
        rollNumber,
        data.year_of_study,
        data.phone || null,
      ]
    );

    const rows = await query(
      `SELECT u.*, d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = ? LIMIT 1`,
      [result.insertId]
    );

    const user = rows[0];
    const token = signAuthToken(user);

    res.status(201).json({
      message: 'Student account created successfully!',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

async function handleRoleLogin(req, res, next, expectedRole = null) {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase();

    const rows = await query(
      `SELECT u.*, d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.email = ? LIMIT 1`,
      [email]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account has been deactivated. Contact Admin.' });
    }

    const valid = await bcrypt.compare(data.password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        error: `This login endpoint is restricted to ${expectedRole} accounts.`,
      });
    }

    const token = signAuthToken(user);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

router.post('/login', (req, res, next) => handleRoleLogin(req, res, next, null));
router.post('/student/login', (req, res, next) => handleRoleLogin(req, res, next, 'student'));
router.post('/coordinator/login', (req, res, next) =>
  handleRoleLogin(req, res, next, 'coordinator')
);
router.post('/admin/login', (req, res, next) => handleRoleLogin(req, res, next, 'admin'));

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT u.*, d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = ? LIMIT 1`,
      [req.user.id]
    );
    res.json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const data = profileUpdateSchema.parse(req.body);
    await query(
      `UPDATE users
       SET full_name = ?, department_id = ?, roll_number = ?, year_of_study = ?, phone = ?
       WHERE id = ?`,
      [
        data.full_name,
        data.department_id ?? req.user.department_id,
        data.roll_number ? data.roll_number.toUpperCase() : req.user.roll_number,
        data.year_of_study ?? req.user.year_of_study,
        data.phone ?? req.user.phone,
        req.user.id,
      ]
    );

    const rows = await query(
      `SELECT u.*, d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = ? LIMIT 1`,
      [req.user.id]
    );
    res.json({ message: 'Profile updated successfully.', user: sanitizeUser(rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.put('/change-password', requireAuth, async (req, res, next) => {
  try {
    const data = passwordSchema.parse(req.body);
    const rows = await query('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    const valid = await bcrypt.compare(data.current_password, rows[0].password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const nextHash = await bcrypt.hash(data.new_password, 10);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [nextHash, req.user.id]);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
