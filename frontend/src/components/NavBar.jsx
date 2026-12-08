import { useContext } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const NavBar = () => {
  const { customer, role, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={role === 'agent' ? '/agent' : '/book'} className="brand-link">
          <span className="brand-icon">SP</span>
          <span>SwiftParcel</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {role !== 'agent' && (
            <>
              <NavLink
                to="/book"
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                Book Parcel
              </NavLink>
              <NavLink
                to="/my-parcels"
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                My Parcels
              </NavLink>
            </>
          )}

          {role === 'agent' && (
            <NavLink
              to="/agent"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Agent Dashboard
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          <span className="nav-user-name">{customer?.name || customer?.email || 'User'}</span>
          {role && <span className="role-pill">{role}</span>}
          <button type="button" className="btn btn-outline-light" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

export default NavBar;
