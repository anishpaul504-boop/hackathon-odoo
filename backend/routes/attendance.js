import express from 'express';
import db from '../db.js';
import { authRequired, adminOnly } from '../middleware/auth.js';

const router = express.Router();
router.use(authRequired);

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}
function hoursBetween(inTime, outTime) {
  if (!inTime || !outTime) return 0;
  const [ih, im] = inTime.split(':').map(Number);
  const [oh, om] = outTime.split(':').map(Number);
  return Math.max(0, (oh * 60 + om - (ih * 60 + im)) / 60);
}

router.post('/check-in', (req, res) => {
  const date = todayStr();
  const existing = db.get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [req.user.id, date]);
  if (existing && existing.check_in) return res.status(409).json({ error: 'Already checked in today' });
  if (existing) {
    db.run('UPDATE attendance SET check_in = ?, status = ? WHERE id = ?', [nowTime(), 'present', existing.id]);
  } else {
    db.run('INSERT INTO attendance (user_id, date, check_in, status) VALUES (?, ?, ?, ?)', [req.user.id, date, nowTime(), 'present']);
  }
  db.run('UPDATE users SET status = ? WHERE id = ?', ['present', req.user.id]);
  const row = db.get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [req.user.id, date]);
  res.json({ attendance: row });
});

router.post('/check-out', (req, res) => {
  const date = todayStr();
  const existing = db.get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [req.user.id, date]);
  if (!existing || !existing.check_in) return res.status(400).json({ error: 'You need to check in first' });
  if (existing.check_out) return res.status(409).json({ error: 'Already checked out today' });
  db.run('UPDATE attendance SET check_out = ? WHERE id = ?', [nowTime(), existing.id]);
  const row = db.get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [req.user.id, date]);
  res.json({ attendance: row });
});

router.get('/today', (req, res) => {
  const date = todayStr();
  const row = db.get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [req.user.id, date]);
  res.json({ attendance: row || null });
});

router.get('/', (req, res) => {
  const { userId, month, from, to } = req.query;
  const targetId = userId ? Number(userId) : req.user.id;
  if (targetId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }

  let sql = `SELECT a.*, u.first_name, u.last_name FROM attendance a JOIN users u ON u.id = a.user_id WHERE a.user_id = ?`;
  const params = [targetId];
  if (month) {
    sql += ` AND a.date LIKE ?`;
    params.push(`${month}%`);
  }
  if (from && to) {
    sql += ` AND a.date BETWEEN ? AND ?`;
    params.push(from, to);
  }
  sql += ' ORDER BY a.date DESC';
  const rows = db.all(sql, params);

  const workHours = rows.reduce((sum, r) => sum + hoursBetween(r.check_in, r.check_out), 0);
  const standardHours = rows.length * 8;
  const extraHours = Math.max(0, workHours - standardHours);

  res.json({
    attendance: rows.map(r => ({ ...r, work_hours: +hoursBetween(r.check_in, r.check_out).toFixed(2) })),
    summary: { totalDays: rows.length, workHours: +workHours.toFixed(2), extraHours: +extraHours.toFixed(2) }
  });
});

router.get('/day/:date', adminOnly, (req, res) => {
  const rows = db.all(
    `SELECT a.*, u.first_name, u.last_name, u.avatar FROM users u
     LEFT JOIN attendance a ON a.user_id = u.id AND a.date = ?
     WHERE u.company_id = ? ORDER BY u.first_name`,
    [req.params.date, req.user.company_id]
  );
  res.json({ attendance: rows });
});

export default router;
