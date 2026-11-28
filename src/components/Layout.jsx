import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAlerts } from '../context/AlertsContext';
import AlertFeed from './AlertFeed';

const NAV = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/geofences', label: 'Geofences', icon: '🗺️' },
  { to: '/vehicles', label: 'Vehicles', icon: '🚚' },
  { to: '/alerts', label: 'Alert Rules', icon: '🔔' },
  { to: '/history', label: 'History', icon: '🕘' },
];

const STATUS_LABEL = { connected: 'Live', connecting: 'Connecting…', reconnecting: 'Reconnecting…', disconnected: 'Offline' };

export default function Layout() {
  const { status, unread, markRead } = useAlerts();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const { pathname } = useLocation();
  const current = NAV.find((n) => n.to === pathname) || NAV[0];

  const openDrawer = () => { setDrawerOpen(true); markRead(); };

  return (
    <div className="shell">
      <aside className={`sidebar ${navOpen ? 'open' : ''}`}>
        <div className="brand"><span className="brand-logo">📍</span> GeoGuard</div>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end onClick={() => setNavOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span>{n.icon}</span> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot muted">Real-time geofencing &amp; fleet alerts</div>
      </aside>
      {navOpen && <div className="backdrop" onClick={() => setNavOpen(false)} />}

      <main className="main">
        <header className="topbar">
          <button className="btn btn-ghost hamburger" onClick={() => setNavOpen(true)} aria-label="Open menu">☰</button>
          <h1>{current.label}</h1>
          <div className="topbar-right">
            <span className={`ws-status ws-${status}`}><span className="pulse" />{STATUS_LABEL[status]}</span>
            <button className="bell" onClick={openDrawer} aria-label="Open live alerts">
              🔔 {unread > 0 && <span className="bell-count">{unread > 99 ? '99+' : unread}</span>}
            </button>
          </div>
        </header>
        <div className="content"><Outlet /></div>
      </main>

      {drawerOpen && <div className="backdrop" onClick={() => setDrawerOpen(false)} />}
      <aside className={`drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="drawer-head">
          <h2>Live alerts</h2>
          <button className="btn btn-ghost btn-sm" onClick={() => setDrawerOpen(false)}>✕</button>
        </div>
        <AlertFeed limit={100} />
      </aside>
    </div>
  );
}
