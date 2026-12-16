import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiGrid, FiHeart, FiSearch, FiUsers } from 'react-icons/fi';
import SearchFilters from '../components/SearchFilters.jsx';
import ProfileCard from '../components/ProfileCard.jsx';
import DiscoverDeck from '../components/DiscoverDeck.jsx';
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
  const [view, setView] = useState('discover');
  const lastWrittenQuery = useRef(null);

  const [filters, setFilters] = useState(() => filtersFromParams(params));

  const debouncedQ = useDebounce(filters.q, 400);
  const debouncedFilters = useMemo(
    () => ({ ...filters, q: debouncedQ }),
    [debouncedQ, filters.city, filters.minAge, filters.maxAge, filters.sort, filters.verified, filters.page, filters.interests.join(','), filters.languages.join(','), filters.availability.join(',')]
  );

  useEffect(() => {
    profileApi.meta().then(({ data }) => setMeta(data.data)).catch(() => {});
  }, []);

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
  }, [debouncedFilters]);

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

  const deckKey = [
    debouncedFilters.q,
    debouncedFilters.city,
    debouncedFilters.minAge,
    debouncedFilters.maxAge,
    debouncedFilters.verified,
    debouncedFilters.sort,
    debouncedFilters.page,
    debouncedFilters.interests.join(','),
    debouncedFilters.languages.join(','),
    debouncedFilters.availability.join(','),
  ].join('|');

  return (
    <div className="container-page py-7 sm:py-10 lg:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="chip">
            <FiUsers className="h-3 w-3" /> Discover
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-navy-800 sm:text-4xl">Explore companions</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-navy-500">
            Find someone whose plans match yours. Like a profile to send a note, or skip to see the next person.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <div className="inline-flex rounded-full bg-mist p-1">
            <button
              type="button"
              onClick={() => setView('discover')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                view === 'discover' ? 'bg-navy-800 text-white shadow-soft' : 'text-navy-600 hover:text-navy-900'
              }`}
              aria-pressed={view === 'discover'}
            >
              <FiHeart className="h-4 w-4" /> Discover
            </button>
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                view === 'grid' ? 'bg-navy-800 text-white shadow-soft' : 'text-navy-600 hover:text-navy-900'
              }`}
              aria-pressed={view === 'grid'}
            >
              <FiGrid className="h-4 w-4" /> Grid
            </button>
          </div>
          <div className="rounded-full border border-navy-800/10 bg-white px-4 py-2 text-xs font-semibold text-navy-600">
            {pagination.total ?? '—'} companions
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        <SearchFilters
          meta={meta}
          filters={filters}
          total={pagination.total}
          onChange={(next) => setFilters((prev) => ({ ...prev, ...next }))}
          onReset={reset}
        />

        {view === 'discover' ? (
          <DiscoverDeck
            key={deckKey}
            profiles={profiles}
            loading={loading}
            error={error}
            onRetry={() => setRetry((n) => n + 1)}
            favoritedIds={ids}
            onFavorite={toggle}
            hasNextPage={pagination.page < pagination.pages}
            onLoadMore={() => {
              setFilters((f) => ({ ...f, page: f.page + 1 }));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onReset={reset}
          />
        ) : loading ? (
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
