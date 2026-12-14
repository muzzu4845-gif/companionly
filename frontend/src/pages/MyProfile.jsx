import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCamera, FiExternalLink, FiImage, FiSave, FiTrash2, FiUpload } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { profileApi } from '../services/endpoints.js';
import { errorMessage, imageUrl } from '../services/api.js';
import { Input, Textarea, Toggle } from '../components/Inputs.jsx';
import Avatar from '../components/Avatar.jsx';
import { DAYS } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

const toList = (value) => (Array.isArray(value) ? value.join(', ') : value || '');

export default function MyProfile() {
  useDocumentTitle('My profile');
  const { user, isCompanion, refresh, setUser } = useAuth();
  const toast = useToast();
  const avatarInput = useRef(null);
  const photoInput = useRef(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    country: '',
    bio: '',
    interests: '',
    languages: '',
    hobbies: '',
    availability: [],
    availabilityNote: '',
    profileVisible: true,
    acceptingBookings: true,
    showPhone: false,
  });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      phone: user.phone || '',
      city: user.location?.city || '',
      country: user.location?.country || '',
      bio: user.bio || '',
      interests: toList(user.interests),
      languages: toList(user.languages),
      hobbies: toList(user.hobbies),
      availability: user.availability || [],
      availabilityNote: user.availabilityNote || '',
      profileVisible: user.profileVisible !== false,
      acceptingBookings: user.acceptingBookings !== false,
      showPhone: Boolean(user.showPhone),
    });
  }, [user]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const toggleDay = (day) =>
    set({
      availability: form.availability.includes(day)
        ? form.availability.filter((d) => d !== day)
        : [...form.availability, day],
    });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await profileApi.update(user.id, {
        name: form.name,
        phone: form.phone,
        bio: form.bio,
        location: { city: form.city, country: form.country },
        interests: form.interests.split(',').map((v) => v.trim()).filter(Boolean),
        languages: form.languages.split(',').map((v) => v.trim()).filter(Boolean),
        hobbies: form.hobbies.split(',').map((v) => v.trim()).filter(Boolean),
        availability: form.availability,
        availabilityNote: form.availabilityNote,
        profileVisible: form.profileVisible,
        acceptingBookings: form.acceptingBookings,
        showPhone: form.showPhone,
      });
      toast.success(data.message || 'Profile updated.');
      setUser((u) => ({ ...u, ...data.data }));
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const uploadImage = async (file, field) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Images must be smaller than 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const { data } = await profileApi.upload(file, field);
      toast.success('Image uploaded.');
      setUser((u) => ({ ...u, ...data.user }));
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async (url) => {
    try {
      const nextPhotos = (user.photos || []).filter((p) => p !== url);
      await profileApi.update(user.id, { photos: nextPhotos });
      await refresh();
      toast.success('Photo removed.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-800">My profile</h1>
          <p className="mt-1 text-sm text-navy-500">Only the details you choose are shown publicly.</p>
        </div>
        {isCompanion && (
          <Link to={`/profiles/${user.id}`} className="btn-outline btn-sm">
            <FiExternalLink className="h-4 w-4" /> View public profile
          </Link>
        )}
      </div>

      <form onSubmit={save} className="space-y-6">
        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-navy-800">Profile photo</h2>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <div className="relative">
              <Avatar src={user.profileImage} name={user.name} size="xl" />
              <button
                type="button"
                onClick={() => avatarInput.current?.click()}
                className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-brand-500 text-white shadow-glow transition hover:bg-brand-600"
                aria-label="Upload profile photo"
              >
                <FiCamera className="h-4 w-4" />
              </button>
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-800">Your main photo</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-navy-500">
                JPG, PNG or WEBP up to 5 MB. Clear, recent photos build trust. Do not upload photos of anyone else.
              </p>
              <button
                type="button"
                onClick={() => avatarInput.current?.click()}
                disabled={uploading}
                className="btn-outline btn-sm mt-3"
              >
                <FiUpload className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload new photo'}
              </button>
              <input
                ref={avatarInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => uploadImage(e.target.files?.[0], 'avatar')}
              />
            </div>
          </div>

          {isCompanion && (
            <div className="mt-6 border-t border-navy-800/5 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-navy-800">Gallery</p>
                  <p className="text-xs text-navy-500">Up to 8 photos. Shown on your profile.</p>
                </div>
                <button type="button" onClick={() => photoInput.current?.click()} className="btn-outline btn-sm" disabled={uploading}>
                  <FiImage className="h-4 w-4" /> Add photo
                </button>
                <input
                  ref={photoInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => uploadImage(e.target.files?.[0], 'photo')}
                />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {(user.photos || []).map((p) => (
                  <div key={p} className="group relative aspect-square overflow-hidden rounded-2xl bg-mist">
                    <img src={imageUrl(p)} alt="Gallery" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(p)}
                      className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-navy-900/70 text-white opacity-0 transition group-hover:opacity-100"
                      aria-label="Remove photo"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {(user.photos || []).length === 0 && (
                  <p className="col-span-full text-xs text-navy-400">No gallery photos yet.</p>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-navy-800">Basic details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" required value={form.name} onChange={(e) => set({ name: e.target.value })} />
            <Input
              label="Phone (private)"
              value={form.phone}
              onChange={(e) => set({ phone: e.target.value })}
              hint="Only shared if you enable it below"
            />
            <Input label="City" value={form.city} onChange={(e) => set({ city: e.target.value })} placeholder="Mumbai" />
            <Input label="Country" value={form.country} onChange={(e) => set({ country: e.target.value })} placeholder="India" />
          </div>
          <Textarea
            label="About me"
            rows={5}
            maxLength={1200}
            value={form.bio}
            onChange={(e) => set({ bio: e.target.value })}
            hint={`${form.bio.length}/1200 — mention the activities you enjoy and what good company means to you.`}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Interests"
              value={form.interests}
              onChange={(e) => set({ interests: e.target.value })}
              hint="Comma separated, e.g. Coffee, Art, Travel"
            />
            <Input
              label="Languages"
              value={form.languages}
              onChange={(e) => set({ languages: e.target.value })}
              hint="Comma separated"
            />
          </div>
          <Input
            label="Hobbies"
            value={form.hobbies}
            onChange={(e) => set({ hobbies: e.target.value })}
            hint="Comma separated — shown to members"
          />
        </section>

        {isCompanion && (
          <section className="card space-y-4 p-6">
            <div>
              <h2 className="font-display text-lg font-bold text-navy-800">Availability</h2>
              <p className="mt-1 text-xs text-navy-500">Pick the days you are usually free for public meetups.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const active = form.availability.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-brand-500 bg-brand-500 text-white'
                        : 'border-navy-800/10 text-navy-600 hover:border-brand-300'
                    }`}
                    aria-pressed={active}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <Input
              label="Availability note"
              maxLength={200}
              value={form.availabilityNote}
              onChange={(e) => set({ availabilityNote: e.target.value })}
              placeholder="e.g. Weekends after 5 pm. Please request 24 hours in advance."
            />
          </section>
        )}

        <section className="card space-y-3 p-6">
          <h2 className="font-display text-lg font-bold text-navy-800">Privacy & visibility</h2>
          {isCompanion && (
            <>
              <Toggle
                checked={form.profileVisible}
                onChange={(v) => set({ profileVisible: v })}
                label="Show my profile in search"
                description="Turn off to hide your profile from members without deleting your account."
              />
              <Toggle
                checked={form.acceptingBookings}
                onChange={(v) => set({ acceptingBookings: v })}
                label="Accepting new meetup requests"
                description="Pause requests when you are busy. Existing conversations stay open."
              />
            </>
          )}
          <Toggle
            checked={form.showPhone}
            onChange={(v) => set({ showPhone: v })}
            label="Share my phone number with confirmed bookings"
            description="Off by default. Your email is never shown publicly."
          />
        </section>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => refresh()} className="btn-outline">
            Reset changes
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            <FiSave className="h-4 w-4" /> {busy ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
