import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiRefreshCw, FiShield } from 'react-icons/fi';
import AuthShell from '../components/AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { authApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useDocumentTitle } from '../hooks/index.js';

export default function VerifyEmail() {
  useDocumentTitle('Verify your email');
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (user?.emailVerified) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await authApi.verifyEmail(code.trim());
      toast.success(data.message);
      if (data.user) setUser(data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      const { data } = await authApi.resendVerification();
      toast.success(data.message);
      if (data.devCode) {
        setDevCode(data.devCode);
        toast.info(`Development code: ${data.devCode}`);
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle={
        user?.email
          ? `We sent a 6-digit code to ${user.email}. Enter it below to unlock requests and messaging.`
          : 'Enter the 6-digit code we emailed you.'
      }
      compact
      footer={
        <Link to="/dashboard" className="link">
          Skip for now — go to dashboard
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4">
          <FiMail className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <p className="text-xs leading-relaxed text-brand-800">
            The code expires after 30 minutes. Check your spam folder if you do not see it. In development, the server
            prints the code to its console.
          </p>
        </div>

        <div>
          <label htmlFor="code" className="label">
            Verification code
          </label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            className="input text-center font-display text-2xl font-bold tracking-[0.6em]"
          />
        </div>

        {devCode && (
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
            Development code: <span className="font-bold tracking-widest">{devCode}</span>
          </p>
        )}

        <button type="submit" disabled={busy || code.length < 6} className="btn-primary w-full py-3.5">
          <FiShield className="h-4 w-4" /> {busy ? 'Verifying…' : 'Verify email'}
        </button>

        <button
          type="button"
          onClick={resend}
          disabled={resending}
          className="btn-outline w-full"
        >
          <FiRefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
          {resending ? 'Sending…' : 'Resend code'}
        </button>
      </form>
    </AuthShell>
  );
}
