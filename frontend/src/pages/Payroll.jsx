import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export default function Payroll() {
  const [rows, setRows] = useState([]);
  const navigate = useNavigate();

  useEffect(() => { api.payroll().then(res => setRows(res.payroll)); }, []);

  const totalNet = rows.reduce((s, r) => s + (r.breakdown?.netPay || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold mb-1">Payroll</h1>
        <p className="text-sm text-[--color-ink-dim]">Company-wide salary structure and monthly net pay.</p>
      </div>

      <div className="card p-5 flex items-center justify-between bg-[--color-violet-soft]/40">
        <span className="font-display font-semibold">Total Monthly Payroll</span>
        <span className="font-mono text-xl font-semibold text-[--color-violet]">₹{totalNet.toLocaleString()}</span>
      </div>

      <div className="card p-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[--color-ink-faint] text-xs uppercase tracking-wide">
              <th className="pb-2 font-medium">Employee</th>
              <th className="pb-2 font-medium">Department</th>
              <th className="pb-2 font-medium">Monthly Wage</th>
              <th className="pb-2 font-medium">Deductions</th>
              <th className="pb-2 font-medium">Net Pay</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.user_id} className="border-t border-[--color-border-soft] cursor-pointer hover:bg-[--color-panel-soft]" onClick={() => navigate(`/employees/${r.user_id}`)}>
                <td className="py-2.5">{r.first_name} {r.last_name}</td>
                <td className="py-2.5 text-[--color-ink-dim]">{r.department || '—'}</td>
                <td className="py-2.5 font-mono">₹{r.monthly_wage?.toLocaleString()}</td>
                <td className="py-2.5 font-mono">₹{r.breakdown.totalDeductions.toLocaleString()}</td>
                <td className="py-2.5 font-mono font-semibold text-[--color-violet]">₹{r.breakdown.netPay.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
