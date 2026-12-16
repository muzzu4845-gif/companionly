import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiLock, FiMail } from 'react-icons/fi';
import AuthShell from '../components/AuthShell.jsx';
import { Input } from '../components/Inputs.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errorMessage } from '../services/api.js';
import { useDocumentTitle } from '../hooks/index.js';

export default function Login() {
  useDocumentTitle('Log in', {
    description: 'Log in to Companionly to manage your meetup requests, chats and saved companions.',
  });
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await login(form.email, form.password);
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      const target = location.state?.from;
      if (target) navigate(target, { replace: true });
      else if (data.user.role === 'admin') navigate('/admin', { replace: true });
      else navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = errorMessage(err, 'Could not log you in.');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to manage your requests, chats and meetups."
      footer={
        <>
          New to Companionly?{' '}
          <Link to="/register" className="link">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="relative">
          <FiMail className="pointer-events-none absolute left-4 top-[2.7rem] h-4 w-4 text-navy-400" />
          <Input
            label="Email"
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
            className="pl-11"
          />
        </div>
        <div className="relative">
          <FiLock className="pointer-events-none absolute left-4 top-[2.7rem] h-4 w-4 text-navy-400" />
          <Input
            label="Password"
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Your password"
            className="pl-11"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-navy-500">Secure login with JWT sessions</span>
          <Link to="/forgot-password" className="text-xs font-semibold text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>

        {error && (
          <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-dashed border-navy-800/15 bg-mist p-4 text-xs leading-relaxed text-navy-500">
        <p className="font-semibold text-navy-700">Demo accounts (seeded)</p>
        <p className="mt-1 break-words">Member: arjun@example.com / User@1234</p>
        <p className="break-words">Companion: priya@example.com / Companion@1234</p>
        <p className="break-words">Admin: admin@companionly.test / Admin@1234</p>
      </div>
    </AuthShell>
  );
}
