import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Store, X } from 'lucide-react';
import { SHOP_INFO } from '../data/sampleQueue';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/generate', label: 'Generate Token' },
  { to: '/my-token', label: 'My Token' },
  { to: '/queue', label: 'Queue Status' },
  { to: '/admin', label: 'Admin' },
  { to: '/about', label: 'About' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" onClick={closeMenu}>
          <Store size={20} aria-hidden="true" />
          <span>{SHOP_INFO.name}</span>
        </Link>

        <button
          type="button"
          className="navbar-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav
          id="primary-navigation"
          className={menuOpen ? 'navbar-links open' : 'navbar-links'}
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={closeMenu}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
