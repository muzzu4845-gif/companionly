import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiExternalLink,
  FiLock,
  FiLogOut,
  FiMail,
  FiShield,
  FiUser,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { authApi, profileApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { Input, Toggle } from '../components/Inputs.jsx';
import { formatDate } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

export default function Settings() {
  useDocumentTitle('Settings');
  const { user, isCompanion, logout, refresh, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [pw, setPw] = useState({ currentPassword: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [privacy, setPrivacy] = useState({
    profileVisible: user.profileVisible !== false,
    acceptingBookings: user.acceptingBookings !== false,
    showPhone: Boolean(user.showPhone),
  });
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  useEffect(() => {
    setPrivacy({
      profileVisible: user.profileVisible !== false,
      acceptingBookings: user.acceptingBookings !== false,
      showPhone: Boolean(user.showPhone),
    });
  }, [user]);

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.password !== pw.confirm) {
      toast.error('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const { data } = await authApi.changePassword(pw.currentPassword, pw.password);
      toast.success(data.message);
      setPw({ currentPassword: '', password: '', confirm: '' });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const savePrivacy = async () => {
    setSavingPrivacy(true);
    try {
      const { data } = await profileApi.update(user.id, privacy);
      setUser((u) => ({ ...u, ...data.data }));
      await refresh();
      toast.success('Privacy settings saved.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingPrivacy(false);
    }
  };

  const doLogout = async () => {
    await logout();
    toast.success('Logged out successfully.');
    navigate('/');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-800">Account settings</h1>
        <p className="mt-1 text-sm text-navy-500">Manage security, privacy and your session.</p>
      </div>

      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-800">Account</h2>
            <p className="mt-1 text-sm text-navy-500">Your login details and verification status.</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              user.emailVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            {user.emailVerified ? <FiCheckCircle className="h-3.5 w-3.5" /> : <FiAlertTriangle className="h-3.5 w-3.5" />}
            {user.emailVerified ? 'Email verified' : 'Email not verified'}
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-mist p-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-500">
              <FiMail className="h-3.5 w-3.5" /> Email
            </p>
            <p className="mt-1.5 truncate text-sm font-semibold text-navy-800">{user.email}</p>
          </div>
          <div className="rounded-2xl bg-mist p-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-500">
              <FiUser className="h-3.5 w-3.5" /> Account type
            </p>
            <p className="mt-1.5 text-sm font-semibold capitalize text-navy-800">
              {isCompanion ? 'Companion' : 'Member'}
            </p>
          </div>
          <div className="rounded-2xl bg-mist p-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-500">
              <FiCheckCircle className="h-3.5 w-3.5" /> Member since
            </p>
            <p className="mt-1.5 text-sm font-semibold text-navy-800">{formatDate(user.createdAt, { year: 'numeric' })}</p>
          </div>
          <div className="rounded-2xl bg-mist p-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-500">
              <FiShield className="h-3.5 w-3.5" /> Profile verification
            </p>
            <p className="mt-1.5 text-sm font-semibold capitalize text-navy-800">
              {user.verificationStatus || (user.isVerified ? 'verified' : 'unverified')}
            </p>
          </div>
        </div>

        {!user.emailVerified && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 p-4">
            <p className="text-xs leading-relaxed text-amber-800">
              Verify your email to send requests, connect and chat.
            </p>
            <Link to="/verify-email" className="btn-sm bg-amber-600 text-white hover:bg-amber-700">
              Verify email
            </Link>
          </div>
        )}
        {isCompanion && user.verificationStatus !== 'verified' && (
          <p className="mt-4 rounded-2xl bg-brand-50 p-4 text-xs leading-relaxed text-brand-800">
            Profile verification is reviewed by our team. Make sure your photo, bio and interests are complete — we
            review pending profiles regularly.
          </p>
        )}
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-navy-800">Privacy</h2>
        <p className="mt-1 text-sm text-navy-500">
          {isCompanion
            ? 'Control how your profile appears and whether you accept new requests.'
            : 'Control what other members can see about you.'}
        </p>
        <div className="mt-4 space-y-3">
          {isCompanion && (
            <>
              <Toggle
                checked={privacy.profileVisible}
                onChange={(v) => setPrivacy((p) => ({ ...p, profileVisible: v }))}
                label="Show my profile in search"
                description="Hide your profile temporarily without deleting your account."
              />
              <Toggle
                checked={privacy.acceptingBookings}
                onChange={(v) => setPrivacy((p) => ({ ...p, acceptingBookings: v }))}
                label="Accepting new meetup requests"
                description="Pause new requests while keeping existing chats and plans."
              />
            </>
          )}
          <Toggle
            checked={privacy.showPhone}
            onChange={(v) => setPrivacy((p) => ({ ...p, showPhone: v }))}
            label="Share my phone number with confirmed bookings"
            description="Off by default. Your email address is never shown publicly."
          />
        </div>
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={savePrivacy} disabled={savingPrivacy} className="btn-primary btn-sm">
            {savingPrivacy ? 'Saving…' : 'Save privacy settings'}
          </button>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-navy-800">Change password</h2>
        <p className="mt-1 text-sm text-navy-500">Use at least 8 characters with a letter and a number.</p>
        <form onSubmit={changePassword} className="mt-4 space-y-4">
          <Input
            label="Current password"
            type="password"
            required
            autoComplete="current-password"
            value={pw.currentPassword}
            onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={pw.password}
              onChange={(e) => setPw({ ...pw, password: e.target.value })}
            />
            <Input
              label="Confirm new password"
              type="password"
              required
              value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
              error={pw.confirm && pw.confirm !== pw.password ? 'Passwords do not match' : ''}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={busy} className="btn-primary btn-sm">
              <FiLock className="h-4 w-4" /> {busy ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-lg font-bold text-navy-800">Session</h2>
        <p className="mt-1 text-sm text-navy-500">Log out of this device. Your data stays safe.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={doLogout} className="btn-outline">
            <FiLogOut className="h-4 w-4" /> Log out
          </button>
          <Link to="/#safety" className="btn-ghost">
            <FiExternalLink className="h-4 w-4" /> Safety centre
          </Link>
        </div>
      </section>
    </div>
  );
}
