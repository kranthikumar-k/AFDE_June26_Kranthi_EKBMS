import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// ── Icons (inline SVG) ─────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const icons = {
    dashboard:  <><rect x="3" y="3" w="7" h="7"/><rect x="14" y="3" w="7" h="7"/><rect x="14" y="14" w="7" h="7"/><rect x="3" y="14" w="7" h="7"/></>,
    articles:   <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></>,
    search:     <><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></>,
    categories: <><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></>,
    approval:   <><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></>,
    users:      <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
    reports:    <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
    profile:    <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
    logout:     <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>,
    bell:       <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>,
    plus:       <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
    menu:       <><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
};

// ── Sidebar ────────────────────────────────────────────────────
function Sidebar({ onClose }) {
  const { user, logout, isAdmin, isAuthor, isReviewer } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItem = (to, icon, label) => (
    <NavLink to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={onClose}>
      <span className="nav-icon"><Icon name={icon}/></span>
      {label}
    </NavLink>
  );

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h2>EK<span>BMS</span></h2>
        <div style={{ fontSize: '.75rem', color: 'rgba(255,255,255,.5)', marginTop: 3 }}>Knowledge Base System</div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Main</div>
          {navItem('/dashboard',   'dashboard',  'Dashboard')}
          {navItem('/articles',    'articles',   'Articles')}
          {navItem('/search',      'search',     'Search')}
          {navItem('/categories',  'categories', 'Categories')}
        </div>

        {(isAuthor()) && (
          <div className="nav-section">
            <div className="nav-section-title">Content</div>
            <NavLink to="/articles/new" className="nav-item" onClick={onClose}>
              <span className="nav-icon"><Icon name="plus"/></span> New Article
            </NavLink>
          </div>
        )}

        {(isReviewer() || isAdmin()) && (
          <div className="nav-section">
            <div className="nav-section-title">Review</div>
            {navItem('/approvals', 'approval', 'Approval Queue')}
          </div>
        )}

        {isAdmin() && (
          <div className="nav-section">
            <div className="nav-section-title">Admin</div>
            {navItem('/users',   'users',   'Users')}
            {navItem('/reports', 'reports', 'Reports')}
          </div>
        )}

        <div className="nav-section">
          <div className="nav-section-title">Account</div>
          {navItem('/profile', 'profile', 'My Profile')}
        </div>
      </nav>

      <div className="sidebar-footer">
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
          <div className="avatar-circle" style={{ width:34, height:34, fontSize:'.8rem' }}>
            {user?.first_name?.[0]}{user?.last_name?.[0]}
          </div>
          <div>
            <div style={{ fontSize:'.8rem', fontWeight:600, color:'#fff' }}>{user?.first_name} {user?.last_name}</div>
            <div style={{ fontSize:'.7rem', color:'rgba(255,255,255,.5)', textTransform:'capitalize' }}>{user?.role?.name}</div>
          </div>
        </div>
        <button className="nav-item" style={{ width:'100%', background:'rgba(255,255,255,.08)', border:'none' }} onClick={handleLogout}>
          <span className="nav-icon"><Icon name="logout"/></span> Sign Out
        </button>
      </div>
    </aside>
  );
}

// ── Header ──────────────────────────────────────────────────────
function Header({ onMenuClick }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="app-header">
      <button className="btn btn-ghost btn-sm" style={{ display:'none' }} onClick={onMenuClick}>
        <Icon name="menu"/>
      </button>

      <form className="header-search" onSubmit={handleSearch}>
        <input
          className="form-control"
          placeholder="Search articles, guides, policies…"
          value={q}
          onChange={e => setQ(e.target.value)}
          style={{ maxWidth: 380 }}
        />
        <button className="btn btn-primary btn-sm" type="submit">Search</button>
      </form>

      <div className="header-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/articles/new')} style={{ gap:6 }}>
          <Icon name="plus" size={16}/> New Article
        </button>
        <button className="btn btn-ghost" style={{ padding:'8px' }}>
          <Icon name="bell" size={20}/>
        </button>
        <div className="avatar-circle" onClick={() => navigate('/profile')} title={user?.email}>
          {user?.first_name?.[0]}{user?.last_name?.[0]}
        </div>
      </div>
    </header>
  );
}

// ── App Layout ──────────────────────────────────────────────────
export default function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar/>
      <div className="main-content">
        <Header/>
        <div className="page-container">
          <Outlet/>
        </div>
      </div>
    </div>
  );
}

export { Icon };
