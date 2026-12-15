import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiLock } from 'react-icons/fi';
import AuthShell from '../components/AuthShell.jsx';
import { Input } from '../components/Inputs.jsx';
import { authApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/index.js';

export default function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const token = params.get('token') || '';
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const { data } = await authApi.resetPassword(token, form.password);
      toast.success(data.message);
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use at least 8 characters with a letter and a number."
      compact
      footer={
        <Link to="/login" className="link">
          Back to login
        </Link>
      }
    >
      {!token ? (
        <div className="space-y-4">
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            This reset link is missing its token. Request a new link from the forgot password page.
          </p>
          <Link to="/forgot-password" className="btn-primary w-full">
            Request a new link
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="relative">
            <FiLock className="pointer-events-none absolute left-4 top-[2.7rem] h-4 w-4 text-navy-400" />
            <Input
              label="New password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="pl-11"
            />
          </div>
          <div className="relative">
            <FiLock className="pointer-events-none absolute left-4 top-[2.7rem] h-4 w-4 text-navy-400" />
            <Input
              label="Confirm new password"
              type="password"
              required
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              className="pl-11"
              error={form.confirm && form.confirm !== form.password ? 'Passwords do not match' : ''}
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
            {busy ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
