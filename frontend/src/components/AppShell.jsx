import { useEffect, useState, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Users, Clock, CalendarDays, Wallet, LogOut, User, ChevronDown } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { api } from '../lib/api';

function StatusDot({ status }) {
  const color = status === 'present' ? 'bg-[--color-good]' : status === 'on_leave' ? 'bg-[--color-warn]' : 'bg-[--color-bad]';
  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${color} ${status === 'present' ? 'dot-pulse' : ''}`} />;
}

function ShiftClock() {
  const [today, setToday] = useState(null);
  const [elapsed, setElapsed] = useState('00:00:00');
  const timerRef = useRef(null);

  async function load() {
    const res = await api.attendanceToday();
    setToday(res.attendance);
  }
  useEffect(() => { load(); }, []);

  useEffect(() => {
    clearInterval(timerRef.current);
    if (today?.check_in && !today?.check_out) {
      timerRef.current = setInterval(() => {
        const [h, m] = today.check_in.split(':').map(Number);
        const start = new Date();
        start.setHours(h, m, 0, 0);
        const diff = Math.max(0, Date.now() - start.getTime());
        const hh = String(Math.floor(diff / 3600000)).padStart(2, '0');
        const mm = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
        const ss = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
        setElapsed(`${hh}:${mm}:${ss}`);
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [today]);

  async function handleCheckIn() {
    const res = await api.checkIn();
    setToday(res.attendance);
  }
  async function handleCheckOut() {
    const res = await api.checkOut();
    setToday(res.attendance);
  }

  const isCheckedIn = today?.check_in && !today?.check_out;
  const isDone = today?.check_in && today?.check_out;

  return (
    <div className="flex items-center gap-3 card px-3 py-1.5">
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${isCheckedIn ? 'bg-[--color-good] dot-pulse' : isDone ? 'bg-[--color-ink-faint]' : 'bg-[--color-bad]'}`} />
        <span className="font-mono text-xs text-[--color-ink-dim]">
          {isCheckedIn ? elapsed : isDone ? `${today.check_in} – ${today.check_out}` : 'Not checked in'}
        </span>
      </div>
      {!today?.check_in && (
        <button onClick={handleCheckIn} className="text-xs font-semibold text-[--color-violet] hover:brightness-110">Check In</button>
      )}
      {isCheckedIn && (
        <button onClick={handleCheckOut} className="text-xs font-semibold text-[--color-bad] hover:brightness-110">Check Out</button>
      )}
    </div>
  );
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const tabs = [
    { to: '/employees', label: 'Employees', icon: Users },
    { to: '/attendance', label: 'Attendance', icon: Clock },
    { to: '/time-off', label: 'Time Off', icon: CalendarDays },
    ...(user?.role === 'admin' ? [{ to: '/payroll', label: 'Payroll', icon: Wallet }] : []),
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)' }}>
      <header className="sticky top-0 z-20 border-b border-[--color-border] backdrop-blur bg-[--color-bg]/90">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2 font-display font-semibold text-[--color-ink]">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[--color-violet] to-[--color-violet-dim]" />
              <span className="hidden sm:inline">HRMS</span>
            </div>
            <nav className="flex items-center gap-1">
              {tabs.map(t => (
                <NavLink
                  key={t.to}
                  to={t.to}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-[--color-violet-soft] text-[--color-violet]' : 'text-[--color-ink-dim] hover:text-[--color-ink]'
                    }`
                  }
                >
                  <t.icon size={15} />
                  <span className="hidden md:inline">{t.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <ShiftClock />
            <div className="relative">
              <button onClick={() => setMenuOpen(o => !o)} className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-[--color-panel]">
                <div className="w-8 h-8 rounded-full bg-[--color-violet-soft] flex items-center justify-center text-[--color-violet] font-display text-sm font-semibold overflow-hidden">
                  {user?.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : (user?.first_name?.[0] || '?')}
                </div>
                <ChevronDown size={14} className="text-[--color-ink-faint]" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-44 card p-1.5 shadow-xl">
                  <button
                    onClick={() => { setMenuOpen(false); navigate(`/employees/${user.id}`); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-[--color-ink] hover:bg-[--color-panel-soft]"
                  >
                    <User size={14} /> My Profile
                  </button>
                  <button
                    onClick={() => { logout(); navigate('/signin'); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-[--color-bad] hover:bg-[--color-panel-soft]"
                  >
                    <LogOut size={14} /> Log Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}

export { StatusDot };
