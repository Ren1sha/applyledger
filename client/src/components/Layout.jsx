import { NavLink, Outlet } from 'react-router-dom';
import { KanbanSquare, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/format.js';

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">AL</div>
          <div>
            <div className="brand-name">ApplyLedger</div>
            <div className="brand-sub">Application Pipeline</div>
          </div>
        </div>

        <nav className="nav-section" aria-label="Primary navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <LayoutDashboard size={17} />
            Overview
          </NavLink>
          <NavLink
            to="/applications"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <KanbanSquare size={17} />
            Applications
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="avatar">{getInitials(user?.name)}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm w-full" onClick={logout}>
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </aside>

      <header className="mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="brand-mark" style={{ width: 28, height: 28, fontSize: 12 }}>
            AL
          </div>
          <span className="brand-name" style={{ fontSize: 14.5 }}>
            ApplyLedger
          </span>
        </div>
        <div className="mobile-nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`}
          >
            Overview
          </NavLink>
          <NavLink
            to="/applications"
            className={({ isActive }) => `btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`}
          >
            Pipeline
          </NavLink>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={logout}
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
