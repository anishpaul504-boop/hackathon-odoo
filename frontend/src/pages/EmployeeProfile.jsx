import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Pencil, Save, X, ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';

const TABS = ['About', 'Private Info', 'Salary Info'];

function Field({ label, value, editing, onChange, type = 'text' }) {
  return (
    <div>
      <label className="text-xs font-medium text-[--color-ink-dim] mb-1 block">{label}</label>
      {editing ? (
        <input className="input" type={type} value={value || ''} onChange={e => onChange(e.target.value)} />
      ) : (
        <p className="text-sm text-[--color-ink] py-2">{value || <span className="text-[--color-ink-faint]">—</span>}</p>
      )}
    </div>
  );
}

export default function EmployeeProfile() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [salary, setSalary] = useState(null);
  const [tab, setTab] = useState('About');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [error, setError] = useState('');

  const isSelf = user && Number(id) === user.id;
  const isAdmin = user?.role === 'admin';
  const canEdit = isSelf || isAdmin;

  function load() {
    api.employee(id).then(res => {
      setEmployee(res.employee);
      setSalary(res.salary);
      setDraft(res.employee);
    });
  }
  useEffect(() => { load(); setEditing(false); setTab('About'); }, [id]);

  async function handleSave() {
    setError('');
    try {
      const res = await api.updateEmployee(id, draft);
      setEmployee(res.employee);
      setEditing(false);
      if (isSelf) refreshUser();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const res = await api.upload(file);
    setDraft(d => ({ ...d, avatar: res.url }));
    if (!editing) {
      await api.updateEmployee(id, { avatar: res.url });
      load();
      if (isSelf) refreshUser();
    }
  }

  if (!employee) return <p className="text-[--color-ink-dim]">Loading…</p>;

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-[--color-ink-dim] hover:text-[--color-ink] mb-5">
        <ArrowLeft size={15} /> Back
      </button>

      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <label className="relative w-20 h-20 rounded-full bg-[--color-violet-soft] flex items-center justify-center text-[--color-violet] font-display text-2xl font-semibold overflow-hidden cursor-pointer group shrink-0">
              {employee.avatar ? <img src={employee.avatar} className="w-full h-full object-cover" /> : `${employee.first_name[0]}${employee.last_name[0]}`}
              {canEdit && (
                <>
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white transition-opacity">Change</div>
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                </>
              )}
            </label>
            <div>
              <h1 className="font-display text-xl font-semibold">{employee.first_name} {employee.last_name}</h1>
              <p className="text-sm text-[--color-ink-dim]">{employee.designation || (employee.role === 'admin' ? 'Admin / HR' : 'Employee')} {employee.department ? `· ${employee.department}` : ''}</p>
              <p className="text-xs font-mono text-[--color-ink-faint] mt-1">{employee.login_id}</p>
            </div>
          </div>

          {canEdit && (
            editing ? (
              <div className="flex gap-2">
                <button onClick={handleSave} className="btn-primary flex items-center gap-1.5 text-sm"><Save size={14} /> Save</button>
                <button onClick={() => { setEditing(false); setDraft(employee); }} className="btn-secondary flex items-center gap-1.5 text-sm"><X size={14} /> Cancel</button>
              </div>
            ) : (
              <button onClick={() => setEditing(true)} className="btn-secondary flex items-center gap-1.5 text-sm"><Pencil size={14} /> Edit</button>
            )
          )}
        </div>
      </div>

      <div className="flex gap-1 border-b border-[--color-border] mb-6">
        {TABS.filter(t => t !== 'Salary Info' || isAdmin || isSelf).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t ? 'border-[--color-violet] text-[--color-violet]' : 'border-transparent text-[--color-ink-dim] hover:text-[--color-ink]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-[--color-bad] mb-4">{error}</p>}

      {tab === 'About' && (
        <div className="card p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field label="First Name" value={editing ? draft.first_name : employee.first_name} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, first_name: v }))} />
          <Field label="Last Name" value={editing ? draft.last_name : employee.last_name} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, last_name: v }))} />
          <Field label="Department" value={editing ? draft.department : employee.department} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, department: v }))} />
          <Field label="Designation" value={editing ? draft.designation : employee.designation} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, designation: v }))} />
          <Field label="Manager" value={editing ? draft.manager : employee.manager} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, manager: v }))} />
          <Field label="Date of Joining" value={editing ? draft.join_date : employee.join_date} type="date" editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, join_date: v }))} />
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1 block">About Me</label>
            {editing ? (
              <textarea className="input" rows={3} value={draft.about || ''} onChange={e => setDraft(d => ({ ...d, about: e.target.value }))} />
            ) : (
              <p className="text-sm text-[--color-ink] py-2">{employee.about || <span className="text-[--color-ink-faint]">No bio added yet.</span>}</p>
            )}
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1 block">Interests & Hobbies</label>
            {editing ? (
              <textarea className="input" rows={2} value={draft.interests || ''} onChange={e => setDraft(d => ({ ...d, interests: e.target.value }))} />
            ) : (
              <p className="text-sm text-[--color-ink] py-2">{employee.interests || <span className="text-[--color-ink-faint]">No interests added yet.</span>}</p>
            )}
          </div>
        </div>
      )}

      {tab === 'Private Info' && (
        <div className="card p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field label="Personal Email" value={editing ? draft.personal_email : employee.personal_email} editing={editing} onChange={v => setDraft(d => ({ ...d, personal_email: v }))} />
          <Field label="Work Email" value={employee.email} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, email: v }))} />
          <Field label="Phone" value={editing ? draft.phone : employee.phone} editing={editing} onChange={v => setDraft(d => ({ ...d, phone: v }))} />
          <Field label="Date of Birth" value={editing ? draft.dob : employee.dob} type="date" editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, dob: v }))} />
          <Field label="Gender" value={editing ? draft.gender : employee.gender} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, gender: v }))} />
          <Field label="Marital Status" value={editing ? draft.marital_status : employee.marital_status} editing={editing && isAdmin} onChange={v => setDraft(d => ({ ...d, marital_status: v }))} />
          <div className="md:col-span-2">
            <Field label="Address" value={editing ? draft.address : employee.address} editing={editing} onChange={v => setDraft(d => ({ ...d, address: v }))} />
          </div>
        </div>
      )}

      {tab === 'Salary Info' && salary && (
        <SalaryTab userId={id} salary={salary} isAdmin={isAdmin} onSaved={load} />
      )}
    </div>
  );
}

function SalaryTab({ userId, salary, isAdmin, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(salary);
  const [breakdown, setBreakdown] = useState(null);

  useEffect(() => { setDraft(salary); }, [salary]);
  useEffect(() => { api.salary(userId).then(res => setBreakdown(res.breakdown)); }, [userId, salary]);

  async function handleSave() {
    await api.updateSalary(userId, draft);
    setEditing(false);
    onSaved();
  }

  const rows = [
    ['Basic Salary', breakdown?.basic, draft.basic_salary_pct, 'basic_salary_pct', '% of wage'],
    ['House Rent Allowance', breakdown?.hra, draft.hra_pct, 'hra_pct', '% of basic'],
    ['Standard Allowance', breakdown?.standardAllowance, draft.standard_allowance_pct, 'standard_allowance_pct', '% of wage'],
    ['Fixed Travel Allowance', breakdown?.travelAllowance, draft.fixed_travel_allowance_pct, 'fixed_travel_allowance_pct', '% of wage'],
  ];

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold">Salary Info</h3>
          {isAdmin && (
            editing ? (
              <div className="flex gap-2">
                <button onClick={handleSave} className="btn-primary text-sm">Save</button>
                <button onClick={() => { setEditing(false); setDraft(salary); }} className="btn-secondary text-sm">Cancel</button>
              </div>
            ) : <button onClick={() => setEditing(true)} className="btn-secondary text-sm flex items-center gap-1.5"><Pencil size={13} /> Edit</button>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-2">
          <div>
            <label className="text-xs text-[--color-ink-dim] block mb-1">Monthly Wage</label>
            {editing ? <input className="input" type="number" value={draft.monthly_wage} onChange={e => setDraft(d => ({ ...d, monthly_wage: +e.target.value }))} /> : <p className="font-mono text-sm">₹{salary.monthly_wage?.toLocaleString()}</p>}
          </div>
          <div>
            <label className="text-xs text-[--color-ink-dim] block mb-1">Yearly Wage</label>
            {editing ? <input className="input" type="number" value={draft.yearly_wage} onChange={e => setDraft(d => ({ ...d, yearly_wage: +e.target.value }))} /> : <p className="font-mono text-sm">₹{salary.yearly_wage?.toLocaleString()}</p>}
          </div>
          <div>
            <label className="text-xs text-[--color-ink-dim] block mb-1"># Working Days/wk</label>
            {editing ? <input className="input" type="number" value={draft.working_days_per_week} onChange={e => setDraft(d => ({ ...d, working_days_per_week: +e.target.value }))} /> : <p className="font-mono text-sm">{salary.working_days_per_week}</p>}
          </div>
          <div>
            <label className="text-xs text-[--color-ink-dim] block mb-1">Block Hours</label>
            {editing ? <input className="input" type="number" value={draft.block_hours} onChange={e => setDraft(d => ({ ...d, block_hours: +e.target.value }))} /> : <p className="font-mono text-sm">{salary.block_hours}/hrs</p>}
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="font-display font-semibold mb-4">Salary Components</h3>
        <div className="space-y-3">
          {rows.map(([label, amount, pct, key, hint]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-2 border-b border-[--color-border-soft] last:border-0">
              <span className="text-sm text-[--color-ink]">{label} <span className="text-[--color-ink-faint] text-xs">({hint})</span></span>
              <div className="flex items-center gap-3">
                {editing ? (
                  <input className="input w-20 text-right" type="number" step="0.01" value={pct} onChange={e => setDraft(d => ({ ...d, [key]: +e.target.value }))} />
                ) : (
                  <span className="text-xs text-[--color-ink-faint] font-mono">{pct}%</span>
                )}
                <span className="font-mono text-sm w-24 text-right">₹{amount?.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6">
        <h3 className="font-display font-semibold mb-4">Deductions</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-[--color-border-soft]">
            <span className="text-sm">Provident Fund (PF)</span>
            <div className="flex items-center gap-3">
              {editing ? <input className="input w-20 text-right" type="number" value={draft.pf_pct} onChange={e => setDraft(d => ({ ...d, pf_pct: +e.target.value }))} /> : <span className="text-xs text-[--color-ink-faint] font-mono">{salary.pf_pct}%</span>}
              <span className="font-mono text-sm w-24 text-right">₹{breakdown?.pf?.toLocaleString()}</span>
            </div>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-sm">Professional Tax</span>
            <div className="flex items-center gap-3">
              {editing ? <input className="input w-20 text-right" type="number" value={draft.professional_tax} onChange={e => setDraft(d => ({ ...d, professional_tax: +e.target.value }))} /> : null}
              <span className="font-mono text-sm w-24 text-right">₹{breakdown?.professionalTax?.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-6 flex items-center justify-between bg-[--color-violet-soft]/40">
        <span className="font-display font-semibold">Net Pay (Monthly)</span>
        <span className="font-mono text-xl font-semibold text-[--color-violet]">₹{breakdown?.netPay?.toLocaleString()}</span>
      </div>
    </div>
  );
}
