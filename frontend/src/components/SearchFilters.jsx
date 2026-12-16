import { useMemo, useState } from 'react';
import { FiChevronDown, FiFilter, FiRotateCcw, FiSearch, FiX } from 'react-icons/fi';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const MultiChips = ({ options = [], value = [], onChange, max = 4 }) => {
  const toggle = (item) => {
    if (value.includes(item)) onChange(value.filter((v) => v !== item));
    else if (value.length < max) onChange([...value, item]);
  };

  const ordered = useMemo(() => {
    const selected = options.filter((o) => value.includes(o));
    const rest = options.filter((o) => !value.includes(o));
    return [...selected, ...rest];
  }, [options, value]);

  return (
    <div className="flex flex-wrap gap-2">
      {ordered.map((opt) => {
        const active = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={`min-h-[38px] rounded-full border px-3 py-2 text-xs font-medium transition active:scale-[0.98] ${
              active
                ? 'border-brand-500 bg-brand-500 text-white shadow-soft'
                : 'border-navy-800/10 bg-white text-navy-600 hover:border-brand-300 hover:text-brand-700'
            }`}
            aria-pressed={active}
          >
            {opt}
          </button>
        );
      })}
      {!options.length && <span className="text-xs text-navy-500">No options available yet</span>}
    </div>
  );
};

export default function SearchFilters({ meta, filters, onChange, onReset, total }) {
  const [expanded, setExpanded] = useState(false);
  const set = (patch) => onChange({ ...filters, page: 1, ...patch });

  const activeCount = [
    filters.city,
    filters.minAge,
    filters.maxAge,
    filters.verified ? 'v' : '',
    ...(filters.interests || []),
    ...(filters.languages || []),
    ...(filters.availability || []),
  ].filter(Boolean).length;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-400" />
            <input
              type="search"
              value={filters.q || ''}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Search by name, interest or city…"
              className="input pl-12 pr-10"
              aria-label="Search companions"
            />
            {filters.q ? (
              <button
                type="button"
                onClick={() => set({ q: '' })}
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-navy-400 hover:bg-mist hover:text-navy-700"
                aria-label="Clear search"
              >
                <FiX className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <select
              value={filters.sort || 'newest'}
              onChange={(e) => set({ sort: e.target.value })}
              className="input min-w-0 cursor-pointer sm:w-auto sm:min-w-[10.5rem]"
              aria-label="Sort results"
            >
              <option value="newest">Newest first</option>
              <option value="age_asc">Youngest first</option>
              <option value="age_desc">Oldest first</option>
              <option value="name">Name A–Z</option>
            </select>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="btn-outline relative justify-center"
              aria-expanded={expanded}
              aria-controls="explore-filters"
            >
              <FiFilter className="h-4 w-4" />
              <span>Filters</span>
              {activeCount > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                  {activeCount}
                </span>
              )}
              <FiChevronDown className={`h-4 w-4 transition ${expanded ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-navy-500">
          <span className="font-semibold text-navy-700">
            {typeof total === 'number' ? `${total} companion${total === 1 ? '' : 's'}` : 'Browse companions'}
          </span>
          <span className="hidden h-1 w-1 rounded-full bg-navy-300 sm:block" />
          <span>{activeCount ? `${activeCount} filter${activeCount === 1 ? '' : 's'} active` : 'Use filters to narrow your match'}</span>
          {activeCount > 0 && (
            <button type="button" onClick={onReset} className="ml-auto inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700">
              <FiRotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div id="explore-filters" className="space-y-5 border-t border-navy-800/5 bg-mist/70 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className="label" htmlFor="filter-city">
                City
              </label>
              <select
                id="filter-city"
                value={filters.city || ''}
                onChange={(e) => set({ city: e.target.value, page: 1 })}
                className="input cursor-pointer"
              >
                <option value="">Any city</option>
                {(meta?.cities || []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 xl:col-span-1">
              <label className="label">Age range</label>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input
                  type="number"
                  min="18"
                  max="99"
                  inputMode="numeric"
                  value={filters.minAge || ''}
                  onChange={(e) => set({ minAge: e.target.value, page: 1 })}
                  placeholder="18"
                  className="input"
                  aria-label="Minimum age"
                />
                <span className="text-sm text-navy-400">to</span>
                <input
                  type="number"
                  min="18"
                  max="99"
                  inputMode="numeric"
                  value={filters.maxAge || ''}
                  onChange={(e) => set({ maxAge: e.target.value, page: 1 })}
                  placeholder="60"
                  className="input"
                  aria-label="Maximum age"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="filter-day">Availability</label>
              <select
                id="filter-day"
                value={(filters.availability || [])[0] || ''}
                onChange={(e) => set({ availability: e.target.value ? [e.target.value] : [], page: 1 })}
                className="input cursor-pointer"
              >
                <option value="">Any day</option>
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 rounded-2xl border border-navy-800/10 bg-white px-4 py-3 text-sm font-medium text-navy-700">
                <input
                  type="checkbox"
                  checked={Boolean(filters.verified)}
                  onChange={(e) => set({ verified: e.target.checked, page: 1 })}
                  className="h-4 w-4 rounded border-navy-300 text-brand-500 focus:ring-brand-400"
                />
                Verified only
              </label>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label className="label mb-0">Interests</label>
              <span className="text-[11px] text-navy-400">Pick up to 4</span>
            </div>
            <MultiChips
              options={meta?.interests || []}
              value={filters.interests || []}
              onChange={(v) => set({ interests: v, page: 1 })}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label className="label mb-0">Languages</label>
              <span className="text-[11px] text-navy-400">Pick up to 4</span>
            </div>
            <MultiChips
              options={meta?.languages || []}
              value={filters.languages || []}
              onChange={(v) => set({ languages: v, page: 1 })}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-800/5 pt-2">
            <p className="text-xs text-navy-500">Tip: city + one interest usually gives the best matches.</p>
            <button type="button" onClick={onReset} className="btn-ghost btn-sm">
              <FiRotateCcw className="h-4 w-4" /> Reset all filters
            </button>
          </div>
        </div>
      )}

      {(activeCount > 0 || filters.q) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-navy-800/5 px-4 py-3 sm:px-5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-navy-500">Active</span>
          {filters.q && (
            <button type="button" onClick={() => set({ q: '' })} className="chip">
              “{filters.q.length > 18 ? `${filters.q.slice(0, 18)}…` : filters.q}” <FiX className="h-3 w-3" />
            </button>
          )}
          {filters.city && (
            <button type="button" onClick={() => set({ city: '' })} className="chip">
              {filters.city} <FiX className="h-3 w-3" />
            </button>
          )}
          {(filters.minAge || filters.maxAge) && (
            <button type="button" onClick={() => set({ minAge: '', maxAge: '' })} className="chip-neutral">
              Age {filters.minAge || '18'}–{filters.maxAge || '60+'} <FiX className="h-3 w-3" />
            </button>
          )}
          {(filters.availability || []).map((d) => (
            <button key={d} type="button" onClick={() => set({ availability: [] })} className="chip-neutral">
              {d} <FiX className="h-3 w-3" />
            </button>
          ))}
          {(filters.interests || []).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => set({ interests: filters.interests.filter((x) => x !== i) })}
              className="chip"
            >
              {i} <FiX className="h-3 w-3" />
            </button>
          ))}
          {(filters.languages || []).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => set({ languages: filters.languages.filter((x) => x !== l) })}
              className="chip-neutral"
            >
              {l} <FiX className="h-3 w-3" />
            </button>
          ))}
          {filters.verified && (
            <button type="button" onClick={() => set({ verified: false })} className="chip-neutral">
              Verified <FiX className="h-3 w-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
