import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export default function SignUp() {
  const [form, setForm] = useState({ companyName: '', firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [createdLoginId, setCreatedLoginId] = useState('');
  const { signup } = useAuth();
  const navigate = useNavigate();

  function update(field, value) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError("Passwords don't match");
      return;
    }
    setLoading(true);
    try {
      const res = await signup(form);
      setCreatedLoginId(res.loginId);
      setTimeout(() => navigate('/employees'), 1800);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (createdLoginId) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--color-bg)' }}>
        <div className="card p-8 max-w-sm text-center">
          <h2 className="font-display text-xl font-semibold mb-2">You're all set</h2>
          <p className="text-sm text-[--color-ink-dim] mb-4">Your system-generated Login ID is</p>
          <p className="font-mono text-lg text-[--color-violet] bg-[--color-violet-soft] rounded-lg py-2">{createdLoginId}</p>
          <p className="text-xs text-[--color-ink-faint] mt-4">Taking you to your dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10" style={{ background: 'var(--color-bg)' }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[--color-violet] to-[--color-violet-dim] mx-auto mb-4" />
          <h1 className="font-display text-2xl font-semibold text-[--color-ink]">Set up your company</h1>
          <p className="text-sm text-[--color-ink-dim] mt-1">Creates your organization and an Admin/HR account.</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Company Name</label>
            <input className="input" value={form.companyName} onChange={e => update('companyName', e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">First Name</label>
              <input className="input" value={form.firstName} onChange={e => update('firstName', e.target.value)} required />
            </div>
            <div>
              <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Last Name</label>
              <input className="input" value={form.lastName} onChange={e => update('lastName', e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Email</label>
            <input className="input" type="email" value={form.email} onChange={e => update('email', e.target.value)} required />
          </div>
          <div>
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Phone</label>
            <input className="input" value={form.phone} onChange={e => update('phone', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Password</label>
              <input className="input" type="password" value={form.password} onChange={e => update('password', e.target.value)} required />
            </div>
            <div>
              <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Confirm Password</label>
              <input className="input" type="password" value={form.confirm} onChange={e => update('confirm', e.target.value)} required />
            </div>
          </div>
          {error && <p className="text-sm text-[--color-bad]">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Creating account…' : 'Sign Up'}</button>
        </form>

        <p className="text-center text-sm text-[--color-ink-dim] mt-5">
          Already have an account? <Link to="/signin" className="text-[--color-violet] font-medium">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
