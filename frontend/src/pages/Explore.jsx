import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSearch, FiUsers } from 'react-icons/fi';
import SearchFilters from '../components/SearchFilters.jsx';
import ProfileCard from '../components/ProfileCard.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CardsSkeleton } from '../components/Skeleton.jsx';
import { profileApi } from '../services/endpoints.js';
import { useDebounce, useDocumentTitle } from '../hooks/index.js';
import { useFavorites } from '../hooks/useFavorites.js';

const arr = (params, key) => params.getAll(key).flatMap((v) => v.split(',')).filter(Boolean);

const filtersFromParams = (params) => ({
  q: params.get('q') || '',
  city: params.get('city') || '',
  minAge: params.get('minAge') || '',
  maxAge: params.get('maxAge') || '',
  interests: arr(params, 'interest'),
  languages: arr(params, 'language'),
  availability: arr(params, 'day'),
  verified: params.get('verified') === 'true',
  sort: params.get('sort') || 'newest',
  page: Number(params.get('page') || 1),
});

export default function Explore() {
  useDocumentTitle('Explore Companions', {
    description:
      'Browse verified 18+ companions by city, age, interests, languages and availability. Compare profiles, save favourites and send a consent-based meetup request.',
  });
  const [params, setParams] = useSearchParams();
  const { ids, toggle } = useFavorites();

  const [meta, setMeta] = useState({ cities: [], interests: [], languages: [], activities: [] });
  const [profiles, setProfiles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  // Last query string written by this component, to tell our own URL updates
  // apart from external navigation (navbar "Explore" link, back/forward).
  const lastWrittenQuery = useRef(null);

  const [filters, setFilters] = useState(() => filtersFromParams(params));

  const debouncedQ = useDebounce(filters.q, 400);
  const debouncedFilters = useMemo(
    () => ({ ...filters, q: debouncedQ }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [debouncedQ, filters.city, filters.minAge, filters.maxAge, filters.sort, filters.verified, filters.page, filters.interests.join(','), filters.languages.join(','), filters.availability.join(',')]
  );

  useEffect(() => {
    profileApi.meta().then(({ data }) => setMeta(data.data)).catch(() => {});
  }, []);

  // Keep the URL shareable
  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.q) next.set('q', filters.q);
    if (filters.city) next.set('city', filters.city);
    if (filters.minAge) next.set('minAge', filters.minAge);
    if (filters.maxAge) next.set('maxAge', filters.maxAge);
    if (filters.verified) next.set('verified', 'true');
    if (filters.sort && filters.sort !== 'newest') next.set('sort', filters.sort);
    if (filters.page > 1) next.set('page', String(filters.page));
    filters.interests.forEach((i) => next.append('interest', i));
    filters.languages.forEach((l) => next.append('language', l));
    filters.availability.forEach((d) => next.append('day', d));
    lastWrittenQuery.current = next.toString();
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedFilters]);

  // Apply external URL changes after mount (e.g. Navbar link to /explore
  // should clear filters, browser back/forward should restore them).
  const queryString = params.toString();
  useEffect(() => {
    if (lastWrittenQuery.current === null) {
      lastWrittenQuery.current = queryString;
      return;
    }
    if (queryString === lastWrittenQuery.current) return;
    lastWrittenQuery.current = queryString;
    setFilters(filtersFromParams(new URLSearchParams(queryString)));
  }, [queryString]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');

    const paramsObj = {
      q: debouncedFilters.q || undefined,
      city: debouncedFilters.city || undefined,
      minAge: debouncedFilters.minAge || undefined,
      maxAge: debouncedFilters.maxAge || undefined,
      interests: debouncedFilters.interests.length ? debouncedFilters.interests.join(',') : undefined,
      languages: debouncedFilters.languages.length ? debouncedFilters.languages.join(',') : undefined,
      availability: debouncedFilters.availability.length ? debouncedFilters.availability.join(',') : undefined,
      verified: debouncedFilters.verified ? 'true' : undefined,
      sort: debouncedFilters.sort,
      page: debouncedFilters.page,
      limit: 12,
    };

    profileApi
      .list(paramsObj)
      .then(({ data }) => {
        if (!alive) return;
        setProfiles(data.data);
        setPagination(data.pagination);
      })
      .catch((err) => alive && setError(err?.response?.data?.message || 'Could not load companions right now.'))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [debouncedFilters, retry]);

  const reset = () => {
    setFilters({
      q: '',
      city: '',
      minAge: '',
      maxAge: '',
      interests: [],
      languages: [],
      availability: [],
      verified: false,
      sort: 'newest',
      page: 1,
    });
  };

  return (
    <div className="container-page py-8 sm:py-10 lg:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="chip">
            <FiUsers className="h-3 w-3" /> Discover
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-navy-800 sm:text-4xl">Explore companions</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy-500">
            Browse verified 18+ profiles. Filter by city, interests and availability, then send a connection or meetup
            request.
          </p>
        </div>
        <div className="inline-flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-soft ring-1 ring-navy-800/5 sm:w-auto sm:min-w-[150px] sm:flex-col sm:justify-center sm:text-center">
          <p className="font-display text-2xl font-extrabold text-brand-600">{pagination.total ?? '—'}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-500">Companions</p>
        </div>
      </div>

      <div className="mt-6 space-y-5 sm:mt-8 sm:space-y-6">
        <SearchFilters
          meta={meta}
          filters={filters}
          total={pagination.total}
          onChange={(next) => setFilters((prev) => ({ ...prev, ...next }))}
          onReset={reset}
        />

        {loading ? (
          <CardsSkeleton count={6} />
        ) : error ? (
          <EmptyState
            icon={FiSearch}
            title="We could not load companions"
            description={error}
            action={
              <button type="button" onClick={() => setRetry((n) => n + 1)} className="btn-primary btn-sm">
                Try again
              </button>
            }
          />
        ) : profiles.length ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {profiles.map((profile, i) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  index={i}
                  favorited={ids.has(profile.id)}
                  onFavorite={toggle}
                />
              ))}
            </div>
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              onChange={(page) => {
                setFilters((f) => ({ ...f, page }));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        ) : (
          <EmptyState
            icon={FiSearch}
            title="No companions match those filters"
            description="Try widening your age range, removing a city filter or exploring different interests."
            action={
              <button type="button" onClick={reset} className="btn-primary btn-sm">
                Reset filters
              </button>
            }
          />
        )}
      </div>
    </div>
  );
}
