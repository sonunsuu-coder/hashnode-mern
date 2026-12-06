import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import Avatar from '../common/Avatar.jsx';

export default function Navbar() {
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="Hashnode home">
          <span className="brand-mark">H</span>
          <span className="brand-name">Hashnode</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className="nav-link">
            Feed
          </NavLink>

          {status === 'loading' && <span className="nav-muted">…</span>}

          {status === 'guest' && (
            <>
              <NavLink to="/login" className="nav-link">
                Log in
              </NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get started
              </Link>
            </>
          )}

          {status === 'authenticated' && user && (
            <>
              <NavLink to="/dashboard" className="nav-link">
                Dashboard
              </NavLink>
              <Link to="/editor/new" className="btn btn-primary btn-sm">
                Write
              </Link>
              <Link to={`/profile/${user._id}`} className="nav-avatar" title={user.name}>
                <Avatar user={user} size={34} />
              </Link>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Log out
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
