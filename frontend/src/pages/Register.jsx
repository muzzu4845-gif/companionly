import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiBriefcase, FiUser } from 'react-icons/fi';
import AuthShell from '../components/AuthShell.jsx';
import { Input, Select, Textarea } from '../components/Inputs.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errorMessage } from '../services/api.js';
import { useDocumentTitle } from '../hooks/index.js';

const firstName = (n) => (n || '').trim().split(' ')[0];

export default function Register() {
  useDocumentTitle('Create account', {
    description:
      'Create your free 18+ Companionly account as a member or companion. Verify your email, set your interests and start planning safe public meetups.',
  });
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('user');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    dateOfBirth: '',
    gender: 'male',
    city: '',
    country: 'India',
    bio: '',
    interests: '',
    languages: '',
    terms: false,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const age = useMemo(() => {
    if (!form.dateOfBirth) return null;
    const dob = new Date(`${form.dateOfBirth}T00:00:00Z`);
    if (Number.isNaN(dob.getTime())) return null;
    // Match the backend calculation, which uses UTC calendar fields.
    const now = new Date();
    let a = now.getUTCFullYear() - dob.getUTCFullYear();
    const m = now.getUTCMonth() - dob.getUTCMonth();
    if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) a -= 1;
    return a;
  }, [form.dateOfBirth]);

  const passwordScore = useMemo(() => {
    const p = form.password;
    let s = 0;
    if (p.length >= 8) s += 1;
    if (/[A-Z]/.test(p)) s += 1;
    if (/[0-9]/.test(p)) s += 1;
    if (/[^A-Za-z0-9]/.test(p)) s += 1;
    return s;
  }, [form.password]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (role === 'companion' && form.gender !== 'female') {
      setError('Companion profiles are available to female members only.');
      return;
    }
    if (age !== null && age < 18) {
      setError('You must be at least 18 years old to join.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.terms) {
      setError('Please confirm that you are 18+ and agree to the community rules.');
      return;
    }

    setBusy(true);
    try {
      const data = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        dateOfBirth: form.dateOfBirth,
        gender: role === 'companion' ? 'female' : form.gender,
        role,
        location: { city: form.city.trim(), country: form.country.trim() },
        bio: form.bio.trim(),
        interests: form.interests.split(',').map((i) => i.trim()).filter(Boolean),
        languages: form.languages.split(',').map((l) => l.trim()).filter(Boolean),
      });
      toast.success(`Welcome, ${firstName(data.user.name)}! Verify your email to unlock requests.`);
      if (data.devCode) toast.info(`Development verification code: ${data.devCode}`);
      navigate('/verify-email', { replace: true });
    } catch (err) {
      const msg = errorMessage(err, 'Could not create your account.');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Two minutes to join. Verify your email, then start exploring."
      footer={
        <>
          Already a member?{' '}
          <Link to="/login" className="link">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <div>
          <span className="label">I want to join as</span>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'user', label: 'Member', desc: 'Discover & request', icon: FiUser },
              { value: 'companion', label: 'Companion', desc: 'Offer your company', icon: FiBriefcase },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setRole(opt.value);
                  // Keep the hidden gender in sync with the chosen role so the
                  // submit-time validation cannot fail unexpectedly.
                  if (opt.value === 'companion') set({ gender: 'female' });
                }}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  role === opt.value
                    ? 'border-brand-500 bg-brand-50/70 ring-1 ring-brand-200'
                    : 'border-navy-800/10 hover:border-brand-300'
                }`}
                aria-pressed={role === opt.value}
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                    role === opt.value ? 'bg-brand-500 text-white' : 'bg-mist text-navy-500'
                  }`}
                >
                  <opt.icon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-navy-800">{opt.label}</span>
                  <span className="block text-[11px] text-navy-500">{opt.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <Input
          label="Full name"
          required
          autoComplete="name"
          value={form.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="Your full name"
          minLength={2}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(e) => set({ email: e.target.value })}
            placeholder="you@example.com"
          />
          <Input
            label="Phone (private)"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => set({ phone: e.target.value })}
            placeholder="+91 98765 43210"
            hint="Never shown publicly"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Date of birth"
            type="date"
            required
            max={new Date().toISOString().slice(0, 10)}
            value={form.dateOfBirth}
            onChange={(e) => set({ dateOfBirth: e.target.value })}
            hint={age !== null ? (age >= 18 ? `${age} years old — eligible` : 'You must be 18+') : 'Adults only'}
          />
          {role === 'companion' ? (
            <div className="rounded-2xl border border-navy-800/10 bg-mist p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Gender</p>
              <p className="mt-2 text-sm font-semibold text-navy-800">Female</p>
              <p className="mt-1 text-xs text-navy-500">Companion profiles are for female members.</p>
            </div>
          ) : (
            <Select label="Gender" value={form.gender} onChange={(e) => set({ gender: e.target.value })}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Prefer not to say</option>
            </Select>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="City"
            required
            value={form.city}
            onChange={(e) => set({ city: e.target.value })}
            placeholder="Mumbai"
          />
          <Input
            label="Country"
            value={form.country}
            onChange={(e) => set({ country: e.target.value })}
            placeholder="India"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set({ password: e.target.value })}
            placeholder="At least 8 characters"
            hint={
              form.password
                ? ['Very weak', 'Weak', 'Okay', 'Strong', 'Excellent'][passwordScore]
                : 'Use letters, numbers and a symbol'
            }
          />
          <Input
            label="Confirm password"
            type="password"
            required
            value={form.confirm}
            onChange={(e) => set({ confirm: e.target.value })}
            placeholder="Repeat your password"
            error={form.confirm && form.confirm !== form.password ? 'Passwords do not match' : ''}
          />
        </div>

        {form.password && (
          <div className="flex gap-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${
                  passwordScore > i ? (passwordScore >= 3 ? 'bg-emerald-500' : 'bg-amber-400') : 'bg-navy-800/10'
                }`}
              />
            ))}
          </div>
        )}

        <Textarea
          label="Short bio"
          rows={3}
          maxLength={1200}
          value={form.bio}
          onChange={(e) => set({ bio: e.target.value })}
          placeholder={
            role === 'companion'
              ? 'Tell members about your interests, the activities you enjoy and how you like to spend an evening.'
              : 'A sentence or two about you and the kind of company you are looking for.'
          }
          hint={`${form.bio.length}/1200`}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Interests"
            value={form.interests}
            onChange={(e) => set({ interests: e.target.value })}
            placeholder="Coffee, Art, Travel"
            hint="Separate with commas"
          />
          <Input
            label="Languages"
            value={form.languages}
            onChange={(e) => set({ languages: e.target.value })}
            placeholder="English, Hindi"
            hint="Separate with commas"
          />
        </div>

        <label className="flex items-start gap-3 rounded-2xl bg-mist p-4">
          <input
            type="checkbox"
            checked={form.terms}
            onChange={(e) => set({ terms: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-navy-300 text-brand-500 focus:ring-brand-400"
            required
          />
          <span className="text-xs leading-relaxed text-navy-600">
            I confirm I am 18 or older and agree to the community rules. Companionly is for non-sexual social meetups
            only, and every request requires the other person's consent.
          </span>
        </label>

        {error && (
          <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
