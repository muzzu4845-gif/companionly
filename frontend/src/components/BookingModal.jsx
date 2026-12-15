import { useState } from 'react';
import { FiCalendar, FiClock, FiMapPin, FiSend } from 'react-icons/fi';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';
import { Field } from './Inputs.jsx';
import { bookingApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ACTIVITIES, ACTIVITY_ICONS, todayISO } from '../utils/constants.js';

export default function BookingModal({ profile, open, onClose, onSuccess }) {
  const toast = useToast();
  const [form, setForm] = useState({
    date: '',
    time: '18:00',
    activity: ACTIVITIES[0],
    location: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await bookingApi.create({
        companionId: profile.id,
        date: form.date,
        time: form.time,
        activity: form.activity,
        location: form.location,
        message: form.message,
      });
      toast.success(data.message || 'Request sent successfully.');
      setForm({ date: '', time: '18:00', activity: ACTIVITIES[0], location: '', message: '' });
      onSuccess?.(data.data);
      onClose?.();
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!profile) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send a meetup request"
      description="Non-sexual companionship only. Always meet in a public place."
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-mist p-3">
          <Avatar src={profile.profileImage} name={profile.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-navy-800">{profile.name}</p>
            <p className="truncate text-xs text-navy-500">
              {profile.location?.city || 'City not set'} · {profile.age ? `${profile.age} yrs` : 'Adult'}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" required htmlFor="booking-date">
            <div className="relative">
              <FiCalendar className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                id="booking-date"
                type="date"
                required
                min={todayISO()}
                value={form.date}
                onChange={(e) => set({ date: e.target.value })}
                className="input pl-11"
              />
            </div>
          </Field>
          <Field label="Time" required htmlFor="booking-time">
            <div className="relative">
              <FiClock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                id="booking-time"
                type="time"
                required
                value={form.time}
                onChange={(e) => set({ time: e.target.value })}
                className="input pl-11"
              />
            </div>
          </Field>
        </div>

        <Field label="Activity" required>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ACTIVITIES.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => set({ activity: a })}
                className={`rounded-2xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  form.activity === a
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-navy-800/10 text-navy-600 hover:border-brand-300'
                }`}
              >
                <span className="mr-1">{ACTIVITY_ICONS[a]}</span>
                {a}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Public meeting place" required hint="A café, restaurant, mall or another public location." htmlFor="booking-location">
          <div className="relative">
            <FiMapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              id="booking-location"
              required
              minLength={3}
              maxLength={200}
              value={form.location}
              onChange={(e) => set({ location: e.target.value })}
              placeholder="e.g. Blue Tokai, Bandra West"
              className="input pl-11"
            />
          </div>
        </Field>

        <Field label="Message" hint="Introduce yourself and share the plan." htmlFor="booking-message">
          <textarea
            id="booking-message"
            rows={3}
            maxLength={1000}
            value={form.message}
            onChange={(e) => set({ message: e.target.value })}
            placeholder="Hi! Would you be free for a coffee and a walk on Saturday evening?"
            className="input resize-y"
          />
        </Field>

        {error && (
          <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-outline">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            <FiSend className="h-4 w-4" /> {submitting ? 'Sending…' : 'Send request'}
          </button>
        </div>
        <p className="text-center text-[11px] leading-relaxed text-navy-400">
          The companion must accept before anything is confirmed. Payments are never requested through this platform.
        </p>
      </form>
    </Modal>
  );
}
