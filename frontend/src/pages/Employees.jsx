import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { StatusDot } from '../components/AppShell';

function AddEmployeeModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', department: '', designation: '', role: 'employee' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field, value) { setForm(f => ({ ...f, [field]: value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.createEmployee(form);
      setResult(res);
      onCreated();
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
          <h3 className="font-display text-lg font-semibold">Add Employee</h3>
          <button onClick={onClose}><X size={18} className="text-[--color-ink-faint]" /></button>
        </div>

        {result ? (
          <div className="space-y-3">
            <p className="text-sm text-[--color-ink-dim]">Employee created. Share these credentials for first login:</p>
            <div className="bg-[--color-panel-soft] rounded-lg p-4 space-y-1.5 font-mono text-sm">
              <p>Login ID: <span className="text-[--color-violet]">{result.loginId}</span></p>
              <p>Temp Password: <span className="text-[--color-violet]">{result.tempPassword}</span></p>
            </div>
            <button className="btn-primary w-full" onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input className="input" placeholder="First Name" value={form.firstName} onChange={e => update('firstName', e.target.value)} required />
              <input className="input" placeholder="Last Name" value={form.lastName} onChange={e => update('lastName', e.target.value)} required />
            </div>
            <input className="input" placeholder="Email" type="email" value={form.email} onChange={e => update('email', e.target.value)} required />
            <div className="grid grid-cols-2 gap-3">
              <input className="input" placeholder="Department" value={form.department} onChange={e => update('department', e.target.value)} />
              <input className="input" placeholder="Designation" value={form.designation} onChange={e => update('designation', e.target.value)} />
            </div>
            <select className="input" value={form.role} onChange={e => update('role', e.target.value)}>
              <option value="employee">Employee</option>
              <option value="admin">Admin / HR</option>
            </select>
            {error && <p className="text-sm text-[--color-bad]">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Creating…' : 'Create Employee'}</button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  function load() {
    api.employees().then(res => setEmployees(res.employees));
  }
  useEffect(() => { load(); }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold">Employees</h1>
          <p className="text-sm text-[--color-ink-dim]">{employees.length} people in your organization</p>
        </div>
        {user?.role === 'admin' && (
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-1.5">
            <Plus size={16} /> Add Employee
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {employees.map(emp => (
          <button
            key={emp.id}
            onClick={() => navigate(`/employees/${emp.id}`)}
            className="card p-4 text-left hover:border-[--color-violet-dim] transition-colors relative group"
          >
            <div className="absolute top-3 right-3">
              <StatusDot status={emp.status} />
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[--color-violet-soft] flex items-center justify-center text-[--color-violet] font-display font-semibold overflow-hidden shrink-0">
                {emp.avatar ? <img src={emp.avatar} className="w-full h-full object-cover" /> : `${emp.first_name[0]}${emp.last_name[0]}`}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-[--color-ink] truncate">{emp.first_name} {emp.last_name}</p>
                <p className="text-xs text-[--color-ink-dim] truncate">{emp.designation || (emp.role === 'admin' ? 'Admin / HR' : 'Employee')}</p>
                <p className="text-[11px] font-mono text-[--color-ink-faint] mt-0.5">{emp.login_id}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {showModal && <AddEmployeeModal onClose={() => setShowModal(false)} onCreated={load} />}
    </div>
  );
}
