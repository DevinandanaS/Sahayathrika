import { Link, useLocation } from 'react-router-dom';
import logo from '../assets/logo.png';
import './Navbar.css';

export default function Navbar() {
  const location = useLocation();

  return (
    <nav className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="navbar-brand">
          <img src={logo} alt="Sahayathrika Logo" className="navbar-logo" />
          <span className="navbar-name">Sahayathrika</span>
        </Link>
        <div className="navbar-links">
          <Link to="/" className={location.pathname === '/' ? 'nav-link active' : 'nav-link'}>Home</Link>
          <Link to="/auth" className="btn-primary nav-cta">Login / Register</Link>
        </div>
      </div>
    </nav>
  );
}
