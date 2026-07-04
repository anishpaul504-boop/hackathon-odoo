import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { signToken, authRequired } from '../middleware/auth.js';
import { generateLoginId, toPublicUser } from '../utils.js';

const router = express.Router();

router.post('/signup', async (req, res) => {
  try {
    const { companyName, firstName, lastName, email, phone, password, logo } = req.body;
    if (!companyName || !firstName || !lastName || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

    const companyId = db.run('INSERT INTO companies (name, logo) VALUES (?, ?)', [companyName, logo || null]);

    const joinDate = new Date().toISOString().slice(0, 10);
    const loginId = generateLoginId(companyName, firstName, lastName, joinDate);
    const passwordHash = bcrypt.hashSync(password, 10);

    const userId = db.run(
      `INSERT INTO users (login_id, company_id, first_name, last_name, email, phone, password_hash, role, join_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', ?)`,
      [loginId, companyId, firstName, lastName, email, phone || null, passwordHash, joinDate]
    );

    db.run(`INSERT INTO salaries (user_id) VALUES (?)`, [userId]);
    for (const [type, allocated] of [['paid_time_off', 24], ['sick_leave', 7], ['unpaid_leave', 0]]) {
      db.run(`INSERT INTO leave_balances (user_id, type, allocated) VALUES (?, ?, ?)`, [userId, type, allocated]);
    }

    const user = db.get('SELECT * FROM users WHERE id = ?', [userId]);
    const token = signToken(user);
    res.json({ token, user: toPublicUser(user), loginId });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Signup failed' });
  }
});

router.post('/signin', (req, res) => {
  try {
    const { loginId, email, password } = req.body;
    if ((!loginId && !email) || !password) {
      return res.status(400).json({ error: 'Login ID/Email and password are required' });
    }
    const user = loginId
      ? db.get('SELECT * FROM users WHERE login_id = ?', [loginId])
      : db.get('SELECT * FROM users WHERE email = ?', [email]);

    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Sign in failed' });
  }
});

router.get('/me', authRequired, (req, res) => {
  const user = db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: toPublicUser(user) });
});

router.post('/change-password', authRequired, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }
  const hash = bcrypt.hashSync(newPassword, 10);
  db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  res.json({ ok: true });
});

export default router;
