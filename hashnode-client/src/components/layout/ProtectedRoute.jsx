import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import LoadingSpinner from '../common/LoadingSpinner.jsx';

/**
 * Wraps routes that need a session. While the stored token is being validated
 * we show a spinner instead of bouncing to /login (which would flash for
 * logged-in users on every refresh).
 */
export default function ProtectedRoute({ children }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <LoadingSpinner label="Checking your session…" />;
  }

  if (status === 'guest') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
