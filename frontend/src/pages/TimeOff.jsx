import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Check } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';

const LEAVE_TYPES = [
  { value: 'paid_time_off', label: 'Paid Time Off' },
  { value: 'sick_leave', label: 'Sick Leave' },
  { value: 'unpaid_leave', label: 'Unpaid Leave' },
];

function labelFor(type) {
  return LEAVE_TYPES.find(t => t.value === type)?.label || type;
}

function statusColor(status) {
  if (status === 'approved') return 'bg-emerald-500/15 text-emerald-400';
  if (status === 'rejected') return 'bg-red-500/15 text-red-400';
  return 'bg-amber-500/15 text-amber-400';
}

function MiniCalendar({ month, selectedRange, onSelectDay, leaveDays = {} }) {
  const year = month.getFullYear();
  const m = month.getMonth();
  const firstDay = new Date(year, m, 1).getDay();
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  function dateStr(d) {
    return `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  function inRange(d) {
    if (!selectedRange.start) return false;
    const ds = dateStr(d);
    const end = selectedRange.end || selectedRange.start;
    return ds >= selectedRange.start && ds <= end;
  }

  return (
    <div>
      <p className="text-center font-display text-sm font-medium mb-2">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[--color-ink-faint] mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={`empty-${i}`} />;
          const ds = dateStr(d);
          const leave = leaveDays[ds];
          return (
            <button
              type="button"
              key={ds}
              onClick={() => onSelectDay(ds)}
              className={`aspect-square rounded-md text-xs flex items-center justify-center transition-colors ${
                inRange(d) ? 'bg-[--color-violet] text-white' : leave ? statusColor(leave) : 'hover:bg-[--color-panel-soft] text-[--color-ink]'
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ApplyLeaveModal({ onClose, onCreated, leaveDays }) {
  const [type, setType] = useState('paid_time_off');
  const [range, setRange] = useState({ start: null, end: null });
  const [remarks, setRemarks] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [month, setMonth] = useState(new Date());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function selectDay(ds) {
    setRange(r => {
      if (!r.start || (r.start && r.end)) return { start: ds, end: null };
      if (ds < r.start) return { start: ds, end: r.start };
      return { start: r.start, end: ds };
    });
  }

  async function handleAttachment(e) {
    const file = e.target.files[0];
    if (!file) return;
    const res = await api.upload(file);
    setAttachment(res.url);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!range.start) { setError('Select a date or date range on the calendar'); return; }
    setError('');
    setLoading(true);
    try {
      await api.applyLeave({ type, startDate: range.start, endDate: range.end || range.start, remarks, attachment });
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 px-4" onClick={onClose}>
      <div className="card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold">Time Off Request</h3>
          <button onClick={onClose}><X size={18} className="text-[--color-ink-faint]" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Time Off Type</label>
            <select className="input" value={type} onChange={e => setType(e.target.value)}>
              {LEAVE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMonth(m => { const d = new Date(m); d.setMonth(d.getMonth() - 1); return d; })} className="p-1 rounded hover:bg-[--color-panel-soft]"><ChevronLeft size={14} /></button>
            <span className="flex-1 text-center text-xs text-[--color-ink-dim]">Select date range</span>
            <button type="button" onClick={() => setMonth(m => { const d = new Date(m); d.setMonth(d.getMonth() + 1); return d; })} className="p-1 rounded hover:bg-[--color-panel-soft]"><ChevronRight size={14} /></button>
          </div>
          <MiniCalendar month={month} selectedRange={range} onSelectDay={selectDay} leaveDays={leaveDays} />
          {range.start && (
            <p className="text-xs text-[--color-ink-dim] text-center font-mono">{range.start} {range.end ? `→ ${range.end}` : ''}</p>
          )}

          <div>
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Remarks</label>
            <textarea className="input" rows={2} value={remarks} onChange={e => setRemarks(e.target.value)} />
          </div>

          {type === 'sick_leave' && (
            <div>
              <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Attachment (sick leave certificate)</label>
              <input type="file" onChange={handleAttachment} className="text-xs text-[--color-ink-dim]" />
            </div>
          )}

          {error && <p className="text-sm text-[--color-bad]">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Submitting…' : 'Submit'}</button>
            <button type="button" onClick={onClose} className="btn-secondary">Discard</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TimeOff() {
  const { user } = useAuth();
  const [balances, setBalances] = useState([]);
  const [requests, setRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [viewAll, setViewAll] = useState(user?.role === 'admin');

  function load() {
    api.leaveBalances().then(res => setBalances(res.balances));
    api.leaveList().then(res => setRequests(res.leaveRequests));
    if (user?.role === 'admin') {
      api.leaveList({ all: 'true' }).then(res => setAllRequests(res.leaveRequests));
    }
  }
  useEffect(() => { load(); }, [user]);

  const leaveDaysMap = {};
  requests.forEach(r => {
    let d = new Date(r.start_date);
    const end = new Date(r.end_date);
    while (d <= end) {
      leaveDaysMap[d.toISOString().slice(0, 10)] = r.status;
      d.setDate(d.getDate() + 1);
    }
  });

  async function decide(id, decision) {
    await api.leaveDecision(id, { decision });
    load();
  }

  const balanceCards = balances.filter(b => b.type !== 'unpaid_leave');

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold mb-1">Time Off</h1>
          <p className="text-sm text-[--color-ink-dim]">
            {user?.role === 'admin' ? 'Review and manage time off for your team.' : 'Apply for leave and track your balance.'}
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">New Request</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {balanceCards.map(b => (
          <div key={b.id} className="card p-5">
            <p className="text-sm font-medium text-[--color-ink-dim] mb-1">{labelFor(b.type)}</p>
            <p className="font-display text-2xl font-semibold">{(b.allocated - b.used).toFixed(1)} <span className="text-sm text-[--color-ink-faint] font-body">/ {b.allocated} days available</span></p>
            <div className="h-1.5 rounded-full bg-[--color-panel-soft] mt-3 overflow-hidden">
              <div className="h-full bg-[--color-violet]" style={{ width: `${b.allocated ? Math.min(100, (b.used / b.allocated) * 100) : 0}%` }} />
            </div>
          </div>
        ))}
      </div>

      {user?.role === 'admin' && (
        <div className="flex gap-1 border-b border-[--color-border] w-fit">
          <button onClick={() => setViewAll(true)} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${viewAll ? 'border-[--color-violet] text-[--color-violet]' : 'border-transparent text-[--color-ink-dim]'}`}>All Employees</button>
          <button onClick={() => setViewAll(false)} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${!viewAll ? 'border-[--color-violet] text-[--color-violet]' : 'border-transparent text-[--color-ink-dim]'}`}>My Requests</button>
        </div>
      )}

      <div className="card p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[--color-ink-faint] text-xs uppercase tracking-wide">
                {viewAll && <th className="pb-2 font-medium">Name</th>}
                <th className="pb-2 font-medium">Start Date</th>
                <th className="pb-2 font-medium">End Date</th>
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 font-medium">Status</th>
                {viewAll && <th className="pb-2 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(viewAll ? allRequests : requests).map(r => (
                <tr key={r.id} className="border-t border-[--color-border-soft]">
                  {viewAll && <td className="py-2.5">{r.first_name} {r.last_name}</td>}
                  <td className="py-2.5 font-mono text-xs">{r.start_date}</td>
                  <td className="py-2.5 font-mono text-xs">{r.end_date}</td>
                  <td className="py-2.5">{labelFor(r.type)}</td>
                  <td className="py-2.5"><span className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusColor(r.status)}`}>{r.status}</span></td>
                  {viewAll && (
                    <td className="py-2.5">
                      {r.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button onClick={() => decide(r.id, 'approved')} className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-400 hover:brightness-125"><Check size={14} /></button>
                          <button onClick={() => decide(r.id, 'rejected')} className="p-1.5 rounded-md bg-red-500/15 text-red-400 hover:brightness-125"><X size={14} /></button>
                        </div>
                      ) : <span className="text-[--color-ink-faint] text-xs">—</span>}
                    </td>
                  )}
                </tr>
              ))}
              {(viewAll ? allRequests : requests).length === 0 && (
                <tr><td colSpan={viewAll ? 6 : 4} className="py-8 text-center text-[--color-ink-faint]">No time off requests yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && <ApplyLeaveModal onClose={() => setShowModal(false)} onCreated={load} leaveDays={leaveDaysMap} />}
    </div>
  );
}
