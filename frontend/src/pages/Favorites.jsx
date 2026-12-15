import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHeart, FiSearch } from 'react-icons/fi';
import ProfileCard from '../components/ProfileCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CardsSkeleton } from '../components/Skeleton.jsx';
import { profileApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/index.js';

export default function Favorites() {
  useDocumentTitle('Favorites');
  const toast = useToast();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removed, setRemoved] = useState(new Set());
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let alive = true;
    profileApi
      .favorites()
      .then(({ data }) => alive && setProfiles(data.data))
      .catch((err) => alive && toast.error(errorMessage(err)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [toast]);

  const toggle = async (profile) => {
    if (busyId) return;
    setBusyId(profile.id);
    try {
      const { data } = await profileApi.favorite(profile.id);
      toast.success(data.message);
      if (!data.favorited) {
        setRemoved((prev) => new Set(prev).add(profile.id));
        setProfiles((list) => list.filter((p) => p.id !== profile.id));
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-800">Saved companions</h1>
          <p className="mt-1 text-sm text-navy-500">Profiles you liked. Saved privately to your account.</p>
        </div>
        <Link to="/explore" className="btn-outline btn-sm">
          <FiSearch className="h-4 w-4" /> Find more
        </Link>
      </div>

      {loading ? (
        <CardsSkeleton count={3} />
      ) : profiles.length ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {profiles.map((p, i) => (
            <ProfileCard
              key={p.id}
              profile={p}
              index={i}
              favorited={!removed.has(p.id)}
              onFavorite={toggle}
              favoriteBusy={busyId === p.id}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FiHeart}
          title="No saved companions yet"
          description="Tap the heart on any profile to save it here for later."
          action={
            <Link to="/explore" className="btn-primary btn-sm">
              Explore companions
            </Link>
          }
        />
      )}
    </div>
  );
}
