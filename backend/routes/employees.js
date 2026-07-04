import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authRequired, adminOnly } from '../middleware/auth.js';
import { generateLoginId, generateTempPassword, toPublicUser } from '../utils.js';

const router = express.Router();
router.use(authRequired);

router.get('/', (req, res) => {
  const rows = db.all(
    `SELECT id, login_id, first_name, last_name, email, department, designation, avatar, status, role
     FROM users WHERE company_id = ? ORDER BY first_name`,
    [req.user.company_id]
  );
  res.json({ employees: rows });
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (req.user.role !== 'admin' && req.user.id !== id) {
    return res.status(403).json({ error: 'You can only view your own profile' });
  }
  const user = db.get('SELECT * FROM users WHERE id = ? AND company_id = ?', [id, req.user.company_id]);
  if (!user) return res.status(404).json({ error: 'Employee not found' });

  const salary = req.user.role === 'admin' || req.user.id === id
    ? db.get('SELECT * FROM salaries WHERE user_id = ?', [id])
    : null;

  res.json({ employee: toPublicUser(user), salary: req.user.role === 'admin' ? salary : null });
});

router.post('/', adminOnly, (req, res) => {
  try {
    const { firstName, lastName, email, phone, department, designation, manager, joinDate, role } = req.body;
    if (!firstName || !lastName || !email) return res.status(400).json({ error: 'Missing required fields' });

    const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: 'Email already in use' });

    const company = db.get('SELECT * FROM companies WHERE id = ?', [req.user.company_id]);
    const jd = joinDate || new Date().toISOString().slice(0, 10);
    const loginId = generateLoginId(company.name, firstName, lastName, jd);
    const tempPassword = generateTempPassword();
    const passwordHash = bcrypt.hashSync(tempPassword, 10);

    const userId = db.run(
      `INSERT INTO users (login_id, company_id, first_name, last_name, email, phone, password_hash, role, department, designation, manager, join_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [loginId, req.user.company_id, firstName, lastName, email, phone || null, passwordHash,
        role === 'admin' ? 'admin' : 'employee', department || null, designation || null, manager || null, jd]
    );
    db.run(`INSERT INTO salaries (user_id) VALUES (?)`, [userId]);
    for (const [type, allocated] of [['paid_time_off', 24], ['sick_leave', 7], ['unpaid_leave', 0]]) {
      db.run(`INSERT INTO leave_balances (user_id, type, allocated) VALUES (?, ?, ?)`, [userId, type, allocated]);
    }

    const user = db.get('SELECT * FROM users WHERE id = ?', [userId]);
    res.json({ employee: toPublicUser(user), loginId, tempPassword });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to create employee' });
  }
});

const EMPLOYEE_EDITABLE = ['phone', 'address', 'avatar', 'about', 'interests', 'personal_email'];
const ADMIN_EDITABLE = [...EMPLOYEE_EDITABLE, 'first_name', 'last_name', 'email', 'department',
  'designation', 'manager', 'join_date', 'dob', 'gender', 'marital_status', 'role'];

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const isSelf = req.user.id === id;
  const isAdmin = req.user.role === 'admin';
  if (!isSelf && !isAdmin) return res.status(403).json({ error: 'Not authorized' });

  const allowed = isAdmin ? ADMIN_EDITABLE : EMPLOYEE_EDITABLE;
  const updates = [];
  const params = [];
  for (const field of allowed) {
    if (field in req.body) {
      updates.push(`${field} = ?`);
      params.push(req.body[field]);
    }
  }
  if (updates.length === 0) return res.status(400).json({ error: 'No valid fields to update' });
  params.push(id);
  db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
  const user = db.get('SELECT * FROM users WHERE id = ?', [id]);
  res.json({ employee: toPublicUser(user) });
});

router.put('/:id/salary', adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const fields = ['compensation_type', 'monthly_wage', 'yearly_wage', 'working_days_per_week', 'block_hours',
    'basic_salary_pct', 'hra_pct', 'standard_allowance_pct', 'fixed_travel_allowance_pct', 'pf_pct', 'professional_tax'];
  const updates = [];
  const params = [];
  for (const f of fields) {
    if (f in req.body) { updates.push(`${f} = ?`); params.push(req.body[f]); }
  }
  if (updates.length === 0) return res.status(400).json({ error: 'No valid fields' });
  const exists = db.get('SELECT id FROM salaries WHERE user_id = ?', [id]);
  if (!exists) db.run('INSERT INTO salaries (user_id) VALUES (?)', [id]);
  params.push(id);
  db.run(`UPDATE salaries SET ${updates.join(', ')} WHERE user_id = ?`, params);
  const salary = db.get('SELECT * FROM salaries WHERE user_id = ?', [id]);
  res.json({ salary });
});

export default router;
