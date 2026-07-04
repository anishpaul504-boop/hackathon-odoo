import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export default function SignIn() {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signin } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const isEmail = loginId.includes('@');
      await signin(isEmail ? { email: loginId, password } : { loginId, password });
      navigate('/employees');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--color-bg)' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[--color-violet] to-[--color-violet-dim] mx-auto mb-4" />
          <h1 className="font-display text-2xl font-semibold text-[--color-ink]">Welcome back</h1>
          <p className="text-sm text-[--color-ink-dim] mt-1">Every workday, perfectly aligned.</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Login ID or Email</label>
            <input className="input" placeholder="e.g. NIAR20260001" value={loginId} onChange={e => setLoginId(e.target.value)} required />
          </div>
          <div>
            <label className="text-xs font-medium text-[--color-ink-dim] mb-1.5 block">Password</label>
            <input className="input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {error && <p className="text-sm text-[--color-bad]">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Signing in…' : 'Sign In'}</button>
        </form>

        <p className="text-center text-sm text-[--color-ink-dim] mt-5">
          Don't have an account? <Link to="/signup" className="text-[--color-violet] font-medium">Sign Up</Link>
        </p>
      </div>
    </div>
  );
}
