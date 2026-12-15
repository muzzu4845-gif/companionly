import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiMail, FiSend } from 'react-icons/fi';
import AuthShell from '../components/AuthShell.jsx';
import { Input } from '../components/Inputs.jsx';
import { authApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/index.js';

export default function ForgotPassword() {
  useDocumentTitle('Forgot password', {
    description: 'Request a password reset link for your Companionly account.',
    noindex: true,
  });
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await authApi.forgotPassword(email.trim());
      setSent(true);
      setDevLink(data.devLink || '');
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email on your account and we will send a secure reset link."
      compact
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline">
          <FiArrowLeft className="h-4 w-4" /> Back to login
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4">
            <FiMail className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-emerald-800">Check your inbox</p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                If an account exists for {email}, a reset link is on its way. The link expires in 30 minutes.
              </p>
            </div>
          </div>
          {devLink && (
            <div className="rounded-2xl border border-dashed border-brand-300 bg-brand-50 p-4 text-xs text-brand-800">
              <p className="font-semibold">Development mode</p>
              <Link to={devLink.replace(/^https?:\/\/[^/]+/, '')} className="mt-1 block break-all underline">
                {devLink}
              </Link>
            </div>
          )}
          <button type="button" onClick={() => setSent(false)} className="btn-outline w-full">
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="relative">
            <FiMail className="pointer-events-none absolute left-4 top-[2.7rem] h-4 w-4 text-navy-400" />
            <Input
              label="Email address"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="pl-11"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
            <FiSend className="h-4 w-4" /> {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
