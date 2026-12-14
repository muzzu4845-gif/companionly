import { useState } from 'react';
import { FiChevronDown, FiFilter, FiRotateCcw, FiSearch, FiX } from 'react-icons/fi';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const MultiChips = ({ options = [], value = [], onChange, max = 4 }) => {
  const toggle = (item) => {
    if (value.includes(item)) onChange(value.filter((v) => v !== item));
    else if (value.length < max) onChange([...value, item]);
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.slice(0, 14).map((opt) => {
        const active = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              active
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-navy-800/10 bg-white text-navy-600 hover:border-brand-300'
            }`}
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
  const set = (patch) => onChange({ ...filters, ...patch });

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
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-400" />
          <input
            type="search"
            value={filters.q || ''}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Search by name, interest or city…"
            className="input pl-12"
            aria-label="Search companions"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={filters.sort || 'newest'}
            onChange={(e) => set({ sort: e.target.value })}
            className="input w-auto min-w-[9rem] cursor-pointer"
            aria-label="Sort results"
          >
            <option value="newest">Newest</option>
            <option value="age_asc">Youngest first</option>
            <option value="age_desc">Oldest first</option>
            <option value="name">Name A–Z</option>
          </select>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="btn-outline relative shrink-0"
            aria-expanded={expanded}
          >
            <FiFilter className="h-4 w-4" /> Filters
            {activeCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                {activeCount}
              </span>
            )}
            <FiChevronDown className={`h-4 w-4 transition ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-5 border-t border-navy-800/5 bg-mist/60 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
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
            <div>
              <label className="label">Age range</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="18"
                  max="99"
                  value={filters.minAge || ''}
                  onChange={(e) => set({ minAge: e.target.value, page: 1 })}
                  placeholder="18"
                  className="input"
                  aria-label="Minimum age"
                />
                <span className="text-navy-400">–</span>
                <input
                  type="number"
                  min="18"
                  max="99"
                  value={filters.maxAge || ''}
                  onChange={(e) => set({ maxAge: e.target.value, page: 1 })}
                  placeholder="60"
                  className="input"
                  aria-label="Maximum age"
                />
              </div>
            </div>
            <div>
              <label className="label">Availability</label>
              <select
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
          </div>

          <div>
            <label className="label">Interests</label>
            <MultiChips
              options={meta?.interests || []}
              value={filters.interests || []}
              onChange={(v) => set({ interests: v, page: 1 })}
            />
          </div>

          <div>
            <label className="label">Languages</label>
            <MultiChips
              options={meta?.languages || []}
              value={filters.languages || []}
              onChange={(v) => set({ languages: v, page: 1 })}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-700">
              <input
                type="checkbox"
                checked={Boolean(filters.verified)}
                onChange={(e) => set({ verified: e.target.checked, page: 1 })}
                className="h-4 w-4 rounded border-navy-300 text-brand-500 focus:ring-brand-400"
              />
              Verified companions only
            </label>
            <button type="button" onClick={onReset} className="btn-ghost btn-sm">
              <FiRotateCcw className="h-4 w-4" /> Reset filters
            </button>
          </div>
        </div>
      )}

      {(activeCount > 0 || filters.q) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-navy-800/5 px-5 py-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-navy-500">
            {typeof total === 'number' ? `${total} companion${total === 1 ? '' : 's'}` : 'Active filters'}
          </span>
          {filters.city && (
            <button type="button" onClick={() => set({ city: '' })} className="chip">
              {filters.city} <FiX className="h-3 w-3" />
            </button>
          )}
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
