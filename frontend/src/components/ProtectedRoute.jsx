import { Navigate, useLocation } from 'react-router-dom';
import { FiRefreshCw } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';
import { PageSkeleton } from './Skeleton.jsx';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading, authError, retry } = useAuth();
  const location = useLocation();

  if (loading) return <PageSkeleton />;

  // A failed session check is not the same as being signed out: keep the
  // token and let the user retry instead of bouncing to the login page.
  if (authError && !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="font-display text-xl font-bold text-navy-800">We could not load your session</h1>
        <p className="text-sm text-navy-500">{authError}</p>
        <button type="button" onClick={retry} className="btn-primary">
          <FiRefreshCw className="h-4 w-4" /> Try again
        </button>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;

  return children;
}
