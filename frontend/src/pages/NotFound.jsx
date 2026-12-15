import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCompass } from 'react-icons/fi';
import { useDocumentTitle } from '../hooks/index.js';

export default function NotFound() {
  useDocumentTitle('Page not found', { description: 'This page could not be found.', noindex: true });

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-4xl bg-brand-gradient text-white shadow-glow">
        <FiCompass className="h-9 w-9" />
      </span>
      <p className="mt-6 font-display text-6xl font-extrabold text-gradient">404</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-navy-800">This page wandered off</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-navy-500">
        The link you followed may be broken, or the page may have been moved. Let us get you back to the good company.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          <FiArrowLeft className="h-4 w-4" /> Back home
        </Link>
        <Link to="/explore" className="btn-outline">
          Explore companions
        </Link>
      </div>
    </div>
  );
}
