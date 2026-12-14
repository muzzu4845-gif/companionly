import { Link } from 'react-router-dom';
import { FiHeart } from 'react-icons/fi';

export default function Logo({ to = '/', light = false, compact = false }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5" aria-label="Companionly home">
      <span className="relative grid h-10 w-10 place-items-center rounded-2xl bg-brand-gradient shadow-glow transition group-hover:scale-105">
        <FiHeart className="h-5 w-5 fill-white text-white" />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-accent-500 ring-2 ring-white" />
      </span>
      {!compact && (
        <span className={`font-display text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-800'}`}>
          Companion<span className="text-accent-500">ly</span>
        </span>
      )}
    </Link>
  );
}
