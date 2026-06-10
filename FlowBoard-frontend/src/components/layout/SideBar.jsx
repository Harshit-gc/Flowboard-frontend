import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const Sidebar = ({
  collapsed,
  setCollapsed,
  unreadCount,
  // DashboardPage-only props:
  activeTab,
  setActiveTab,
}) => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const navItems = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      path: '/dashboard',
      state: { tab: 'dashboard' },
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      ),
    },
    {
      key: 'workspaces',
      label: 'Workspaces',
      path: '/dashboard',
      state: { tab: 'workspaces' },
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="5" r="2" />
          <circle cx="5" cy="19" r="2" />
          <circle cx="19" cy="19" r="2" />
          <path strokeLinecap="round" d="M12 7v4M12 11l-5 6M12 11l5 6" />
        </svg>
      ),
    },
    {
      key: 'boards',
      label: 'Boards',
      path: '/dashboard',
      state: { tab: 'boards' },
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path strokeLinecap="round" d="M3 9h18M9 21V9" />
        </svg>
      ),
    },
    {
      key: 'my-cards',
      label: 'My Cards',
      path: '/dashboard',
      state: { tab: 'my-cards' },
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path strokeLinecap="round" d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      ),
    },
    {
      key: 'notifications',
      label: 'Notifications',
      path: '/dashboard',
      state: { tab: 'notifications' },
      badge: unreadCount,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
    },
    {
      key: 'profile',
      label: 'Profile',
      path: '/profile',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="4" />
          <path strokeLinecap="round" d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      ),
    },
  ];

  // Determines which nav item is highlighted as active.
  // - DashboardPage: driven by activeTab state (tab switching within the page)
  // - ProfilePage: 'profile' item is always active
  // - WorkspacePage: 'workspaces' item is always active
  // - AdminPage: none of the nav items are active (the Admin button below is highlighted)
  const getActive = (key) => {
    if (activeTab !== undefined) return activeTab === key;
    if (window.location.pathname === '/profile') return key === 'profile';
    if (window.location.pathname.startsWith('/workspace')) return key === 'workspaces';
    return false;
  };

  const handleNavClick = (item) => {
    if (item.key === 'profile') {
      navigate('/profile');
      return;
    }
    // DashboardPage: switch tab without navigating away
    if (setActiveTab) {
      setActiveTab(item.key);
      return;
    }
    // Other pages: navigate to dashboard with the right tab + persist to localStorage
    if (item.state?.tab) {
      localStorage.setItem('activeDashboardTab', item.state.tab);
    } else {
      localStorage.setItem('activeDashboardTab', item.key);
    }
    navigate(item.path, { state: item.state });
  };

  // AdminPage: the Admin Panel button is always highlighted (active page)
  const isAdminPage = window.location.pathname === '/admin';

  return (
    <aside style={{
      width: collapsed ? 64 : 224,
      minHeight: '100vh', background: '#fff', borderRight: '1px solid #f0f0f5',
      display: 'flex', flexDirection: 'column', transition: 'width 0.22s cubic-bezier(.4,0,.2,1)',
      overflow: 'hidden', flexShrink: 0, position: 'sticky', top: 0, height: '100vh',
    }}>
      {/* Logo */}
      <div onClick={() => navigate('/dashboard')} style={{ padding: collapsed ? '20px 0' : '20px 18px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #f0f0f5', cursor: 'pointer' }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#6366f1 0%,#818cf8 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginLeft: collapsed ? 15 : 0 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="8" cy="8" r="2.5" fill="#fff" opacity="0.9" />
            <circle cx="16" cy="8" r="2.5" fill="#fff" opacity="0.9" />
            <circle cx="8" cy="16" r="2.5" fill="#fff" opacity="0.9" />
            <circle cx="16" cy="16" r="2.5" fill="#fff" opacity="0.9" />
          </svg>
        </div>
        {!collapsed && <span style={{ fontWeight: 800, fontSize: 17, color: '#111827', whiteSpace: 'nowrap', letterSpacing: '-0.3px' }}>Flowboard</span>}
      </div>

      {/* Nav items */}
      <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
        {navItems.map(item => {
          const active = getActive(item.key);
          return (
            <button key={item.key}
              onClick={() => handleNavClick(item)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center',
                gap: 10, padding: collapsed ? '10px 0' : '10px 11px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                background: active ? '#eef2ff' : 'transparent',
                borderRadius: 10,
                color: active ? '#6366f1' : '#6b7280',
                fontWeight: active ? 700 : 500, fontSize: 14,
                border: 'none', cursor: 'pointer', transition: 'background 0.13s, color 0.13s',
                position: 'relative',
              }}
              onMouseEnter={e => { if (!active) { e.currentTarget.style.background = '#f9fafb'; e.currentTarget.style.color = '#374151'; } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7280'; } }}>
              <span style={{ display: 'flex', flexShrink: 0 }}>{item.icon}</span>
              {!collapsed && <span style={{ whiteSpace: 'nowrap', flex: 1, textAlign: 'left' }}>{item.label}</span>}
              {item.badge > 0 && (
                <span style={{ background: '#ef4444', color: '#fff', borderRadius: 999, fontSize: 10, fontWeight: 700, padding: '1px 6px', position: collapsed ? 'absolute' : 'static', top: collapsed ? 5 : 'auto', right: collapsed ? 5 : 'auto', minWidth: 18, textAlign: 'center' }}>
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Admin Panel section — shown only to admins */}
        {isAdmin && (
          <>
            {!collapsed && <div style={{ padding: '14px 11px 4px', fontSize: 11, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.08em' }}>ADMIN</div>}
            <button onClick={() => navigate('/admin')}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: collapsed ? '10px 0' : '10px 11px', justifyContent: collapsed ? 'center' : 'flex-start', background: isAdminPage ? '#eef2ff' : 'transparent', borderRadius: 10, color: isAdminPage ? '#6366f1' : '#6b7280', fontWeight: isAdminPage ? 700 : 500, fontSize: 14, border: 'none', cursor: 'pointer' }}
              onMouseEnter={e => { if (!isAdminPage) { e.currentTarget.style.background = '#f9fafb'; e.currentTarget.style.color = '#374151'; } }}
              onMouseLeave={e => { if (!isAdminPage) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7280'; } }}>
              <span style={{ display: 'flex', flexShrink: 0 }}>
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197" />
                </svg>
              </span>
              {!collapsed && <span style={{ whiteSpace: 'nowrap', flex: 1, textAlign: 'left' }}>Admin Panel</span>}
            </button>
          </>
        )}
      </nav>

      {/* Collapse toggle */}
      <div style={{ borderTop: '1px solid #f0f0f5', padding: '12px 10px' }}>
        <button onClick={() => setCollapsed(!collapsed)}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, justifyContent: collapsed ? 'center' : 'flex-start', background: 'none', border: 'none', color: '#9ca3af', fontSize: 13, fontWeight: 500, cursor: 'pointer', padding: '8px 0', borderRadius: 8 }}
          onMouseEnter={e => e.currentTarget.style.color = '#6b7280'}
          onMouseLeave={e => e.currentTarget.style.color = '#9ca3af'}>
          <span style={{ display: 'flex', transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
          </span>
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;