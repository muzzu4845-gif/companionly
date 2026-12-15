import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/** Loads the signed-in member's favourite ids and exposes a toggle. */
export const useFavorites = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [ids, setIds] = useState(() => new Set());
  const [loading, setLoading] = useState(false);
  // True once the user has toggled something locally, so a slower initial
  // GET cannot overwrite the newer state.
  const mutated = useRef(false);
  // Prevent overlapping toggles on the same profile.
  const inFlight = useRef(new Set());

  useEffect(() => {
    let alive = true;
    mutated.current = false;
    if (!user || user.role !== 'user') {
      setIds(new Set());
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    profileApi
      .favorites()
      .then(({ data }) => {
        if (alive && !mutated.current) setIds(new Set(data.data.map((p) => p.id)));
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user]);

  const toggle = useCallback(
    async (profile) => {
      if (!user) {
        toast.info('Log in to save companions to your favourites.');
        navigate('/login');
        return null;
      }
      if (!profile?.id || inFlight.current.has(profile.id)) return null;
      inFlight.current.add(profile.id);
      try {
        const { data } = await profileApi.favorite(profile.id);
        mutated.current = true;
        setIds((prev) => {
          const next = new Set(prev);
          if (data.favorited) next.add(profile.id);
          else next.delete(profile.id);
          return next;
        });
        toast.success(data.message);
        return data.favorited;
      } catch (err) {
        toast.error(errorMessage(err));
        return null;
      } finally {
        inFlight.current.delete(profile.id);
      }
    },
    [user, toast, navigate]
  );

  return { ids, toggle, loading, setIds };
};
