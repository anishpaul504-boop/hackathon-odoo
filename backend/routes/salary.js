import express from 'express';
import db from '../db.js';
import { authRequired, adminOnly } from '../middleware/auth.js';

const router = express.Router();
router.use(authRequired);

function computeBreakdown(salary) {
  const wage = salary.monthly_wage || 0;
  const basic = wage * (salary.basic_salary_pct / 100);
  const hra = basic * (salary.hra_pct / 100);
  const standardAllowance = wage * (salary.standard_allowance_pct / 100);
  const travelAllowance = wage * (salary.fixed_travel_allowance_pct / 100);
  const grossEarnings = basic + hra + standardAllowance + travelAllowance;
  const pf = basic * (salary.pf_pct / 100);
  const professionalTax = salary.professional_tax || 0;
  const totalDeductions = pf + professionalTax;
  const netPay = grossEarnings - totalDeductions;
  return {
    basic: +basic.toFixed(2),
    hra: +hra.toFixed(2),
    standardAllowance: +standardAllowance.toFixed(2),
    travelAllowance: +travelAllowance.toFixed(2),
    grossEarnings: +grossEarnings.toFixed(2),
    pf: +pf.toFixed(2),
    professionalTax,
    totalDeductions: +totalDeductions.toFixed(2),
    netPay: +netPay.toFixed(2)
  };
}

router.get('/:userId', (req, res) => {
  const id = Number(req.params.userId);
  if (req.user.role !== 'admin' && req.user.id !== id) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  const salary = db.get('SELECT * FROM salaries WHERE user_id = ?', [id]);
  if (!salary) return res.status(404).json({ error: 'Salary record not found' });
  res.json({ salary, breakdown: computeBreakdown(salary) });
});

router.get('/', adminOnly, (req, res) => {
  const rows = db.all(
    `SELECT s.*, u.first_name, u.last_name, u.department, u.designation
     FROM salaries s JOIN users u ON u.id = s.user_id WHERE u.company_id = ? ORDER BY u.first_name`,
    [req.user.company_id]
  );
  const withBreakdown = rows.map(r => ({ ...r, breakdown: computeBreakdown(r) }));
  res.json({ payroll: withBreakdown });
});

export default router;
