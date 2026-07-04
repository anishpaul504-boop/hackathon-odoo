import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';

function fmtMonth(d) {
  return d.toISOString().slice(0, 7);
}

export default function Attendance() {
  const { user } = useAuth();
  const [cursor, setCursor] = useState(new Date());
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [dayView, setDayView] = useState(null);

  useEffect(() => {
    if (user?.role === 'admin') {
      const dateStr = new Date().toISOString().slice(0, 10);
      api.attendanceDay(dateStr).then(res => setDayView(res.attendance));
    }
  }, [user]);

  useEffect(() => {
    api.attendanceList({ month: fmtMonth(cursor) }).then(res => {
      setRows(res.attendance);
      setSummary(res.summary);
    });
  }, [cursor]);

  function shiftMonth(delta) {
    setCursor(c => {
      const d = new Date(c);
      d.setMonth(d.getMonth() + delta);
      return d;
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold mb-1">Attendance</h1>
        <p className="text-sm text-[--color-ink-dim]">
          {user?.role === 'admin' ? 'Company-wide attendance overview and your own log.' : 'Your day-wise attendance for the selected month.'}
        </p>
      </div>

      {user?.role === 'admin' && dayView && (
        <div className="card p-5">
          <h3 className="font-display font-semibold mb-4">Today · {new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'long', year: 'numeric' })}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dayView.map(r => (
              <div key={r.user_id} className="flex items-center justify-between bg-[--color-panel-soft] rounded-lg px-3 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[--color-violet-soft] flex items-center justify-center text-[--color-violet] text-xs font-semibold shrink-0">
                    {r.first_name[0]}{r.last_name[0]}
                  </div>
                  <span className="text-sm truncate">{r.first_name} {r.last_name}</span>
                </div>
                <span className={`text-xs font-mono px-2 py-0.5 rounded-full ${r.check_in ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                  {r.check_in ? `${r.check_in}${r.check_out ? ` – ${r.check_out}` : ''}` : 'Absent'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <button onClick={() => shiftMonth(-1)} className="p-1.5 rounded-md hover:bg-[--color-panel-soft]"><ChevronLeft size={16} /></button>
            <span className="font-display font-medium">{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
            <button onClick={() => shiftMonth(1)} className="p-1.5 rounded-md hover:bg-[--color-panel-soft]"><ChevronRight size={16} /></button>
          </div>
          {summary && (
            <div className="flex gap-5 text-sm text-[--color-ink-dim]">
              <span>Present days: <b className="text-[--color-ink]">{summary.totalDays}</b></span>
              <span>Work hours: <b className="text-[--color-ink]">{summary.workHours}</b></span>
              <span>Extra hours: <b className="text-[--color-ink]">{summary.extraHours}</b></span>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[--color-ink-faint] text-xs uppercase tracking-wide">
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Check In</th>
                <th className="pb-2 font-medium">Check Out</th>
                <th className="pb-2 font-medium">Work Hours</th>
                <th className="pb-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-t border-[--color-border-soft]">
                  <td className="py-2.5 font-mono text-xs">{r.date}</td>
                  <td className="py-2.5">{r.check_in || '—'}</td>
                  <td className="py-2.5">{r.check_out || '—'}</td>
                  <td className="py-2.5 font-mono">{r.work_hours}</td>
                  <td className="py-2.5">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 capitalize">{r.status}</span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-[--color-ink-faint]">No attendance records for this month.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
