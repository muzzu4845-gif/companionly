import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

export default function Pagination({ page = 1, pages = 1, onChange }) {
  if (pages <= 1) return null;
  const windowStart = Math.max(1, Math.min(page - 1, pages - 2));
  const numbers = Array.from({ length: Math.min(3, pages) }, (_, i) => windowStart + i).filter((n) => n <= pages);

  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="btn-outline btn-sm min-w-[96px]"
        aria-label="Previous page"
      >
        <FiChevronLeft className="h-4 w-4" /> Prev
      </button>
      <div className="flex items-center gap-2">
        {numbers[0] > 1 && <span className="px-1 text-sm text-navy-400">…</span>}
        {numbers.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={`grid h-10 w-10 place-items-center rounded-full text-sm font-semibold transition ${
              n === page ? 'bg-brand-500 text-white shadow-glow' : 'bg-white text-navy-600 ring-1 ring-inset ring-navy-800/5 hover:bg-brand-50'
            }`}
          >
            {n}
          </button>
        ))}
        {numbers[numbers.length - 1] < pages && <span className="px-1 text-sm text-navy-400">…</span>}
      </div>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="btn-outline btn-sm min-w-[96px]"
        aria-label="Next page"
      >
        Next <FiChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
