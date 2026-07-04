import express from 'express';
import db from '../db.js';
import { authRequired, adminOnly } from '../middleware/auth.js';

const router = express.Router();
router.use(authRequired);

function daysBetween(start, end) {
  const d1 = new Date(start), d2 = new Date(end);
  return Math.round((d2 - d1) / 86400000) + 1;
}

router.get('/balances', (req, res) => {
  const targetId = req.query.userId ? Number(req.query.userId) : req.user.id;
  if (targetId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }
  const rows = db.all('SELECT * FROM leave_balances WHERE user_id = ?', [targetId]);
  res.json({ balances: rows });
});

router.post('/', (req, res) => {
  const { type, startDate, endDate, remarks, attachment } = req.body;
  if (!type || !startDate || !endDate) return res.status(400).json({ error: 'Missing required fields' });
  const days = daysBetween(startDate, endDate);
  const id = db.run(
    `INSERT INTO leave_requests (user_id, type, start_date, end_date, days, remarks, attachment, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [req.user.id, type, startDate, endDate, days, remarks || null, attachment || null]
  );
  const row = db.get('SELECT * FROM leave_requests WHERE id = ?', [id]);
  res.json({ leaveRequest: row });
});

router.get('/', (req, res) => {
  const { all, userId, status } = req.query;
  let sql = `SELECT lr.*, u.first_name, u.last_name FROM leave_requests lr JOIN users u ON u.id = lr.user_id WHERE u.company_id = ?`;
  const params = [req.user.company_id];

  if (req.user.role === 'admin' && all === 'true') {

  } else if (userId && req.user.role === 'admin') {
    sql += ' AND lr.user_id = ?';
    params.push(Number(userId));
  } else {
    sql += ' AND lr.user_id = ?';
    params.push(req.user.id);
  }
  if (status) {
    sql += ' AND lr.status = ?';
    params.push(status);
  }
  sql += ' ORDER BY lr.created_at DESC';
  const rows = db.all(sql, params);
  res.json({ leaveRequests: rows });
});

router.put('/:id/decision', adminOnly, (req, res) => {
  const { decision, comment } = req.body;
  if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'Invalid decision' });

  const request = db.get('SELECT * FROM leave_requests WHERE id = ?', [req.params.id]);
  if (!request) return res.status(404).json({ error: 'Leave request not found' });

  db.run('UPDATE leave_requests SET status = ?, admin_comment = ? WHERE id = ?', [decision, comment || null, req.params.id]);

  if (decision === 'approved') {
    const balance = db.get('SELECT * FROM leave_balances WHERE user_id = ? AND type = ?', [request.user_id, request.type]);
    if (balance) {
      db.run('UPDATE leave_balances SET used = used + ? WHERE id = ?', [request.days, balance.id]);
    }
  }
  const row = db.get('SELECT * FROM leave_requests WHERE id = ?', [req.params.id]);
  res.json({ leaveRequest: row });
});

export default router;
