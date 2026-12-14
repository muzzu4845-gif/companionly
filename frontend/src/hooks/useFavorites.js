import { useCallback, useEffect, useState } from 'react';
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

  useEffect(() => {
    let alive = true;
    if (!user || user.role !== 'user') {
      setIds(new Set());
      return undefined;
    }
    setLoading(true);
    profileApi
      .favorites()
      .then(({ data }) => {
        if (alive) setIds(new Set(data.data.map((p) => p.id)));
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
      try {
        const { data } = await profileApi.favorite(profile.id);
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
      }
    },
    [user, toast, navigate]
  );

  return { ids, toggle, loading, setIds };
};
