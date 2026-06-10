import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/authApi';
import { timeAgo } from '../../utils/dateUtils';

const BellIcon = () => (
  <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="#6b7280" strokeWidth="2">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2">
    <circle cx="11" cy="11" r="8" />
    <path strokeLinecap="round" d="M21 21l-4.35-4.35" />
  </svg>
);

const TopBar = ({
  email,
  unreadCount,
  notifications,
  onBellClick,
  showNotif,
  onMarkRead,
  onMarkAll,
  onDeleteNotif,
  onLogout,
  deletingNotif,
  clearingRead,
  onClearRead,
  showSearch = false,
  notifRef,
}) => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [showUser, setShowUser] = useState(false);

  // Search state — only used when showSearch=true (DashboardPage)
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const userRef   = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSearch]);

  useEffect(() => {
    if (!showUser) return;
    const handleClickOutside = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) {
        setShowUser(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUser]);

  const handleSearch = useCallback(async (val) => {
    setSearch(val);
    if (!val.trim()) { setSearchResults([]); setShowResults(false); return; }
    setSearchLoading(true);
    setShowResults(true);
    try {
      const res = await authApi.searchUsers(val.trim());
      const results = Array.isArray(res.data) ? res.data : [res.data].filter(Boolean);
      setSearchResults(results);
    } catch {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  return (
    <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #f0f0f7', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 40, gap: 20 }}>

      {/* Search bar — only on DashboardPage */}
      {showSearch ? (
        <div ref={searchRef} style={{ position: 'relative', flex: 1, maxWidth: 480 }}>
          <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', display: 'flex', zIndex: 1 }}>
            <SearchIcon />
          </span>
          <input
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search users by name..."
            style={{ width: '100%', paddingLeft: 38, paddingRight: search ? 36 : 16, height: 40, border: '1.5px solid #e5e7eb', borderRadius: 22, fontSize: 13.5, color: '#374151', outline: 'none', background: '#f9fafb', boxSizing: 'border-box', fontFamily: 'inherit' }}
            onFocus={e => { e.target.style.border = '1.5px solid #c7d2fe'; e.target.style.background = '#fff'; setShowResults(search.length > 0); }}
            onBlur={e => { e.target.style.border = '1.5px solid #e5e7eb'; e.target.style.background = '#f9fafb'; }}
          />
          {search && (
            <button
              onClick={() => { setSearch(''); setSearchResults([]); setShowResults(false); }}
              style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 16, display: 'flex', alignItems: 'center', padding: 0 }}>
              ✕
            </button>
          )}
          {showResults && (
            <div style={{ position: 'absolute', top: 48, left: 0, right: 0, background: '#fff', borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '1px solid #f0f0f5', zIndex: 50, overflow: 'hidden', maxHeight: 360, overflowY: 'auto' }}>
              {searchLoading && (
                <div style={{ padding: '20px 0', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                  <div style={{ fontSize: 20, marginBottom: 6 }}>🔍</div>
                  Searching...
                </div>
              )}
              {!searchLoading && search && searchResults.length === 0 && (
                <div style={{ padding: '24px 0', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>👤</div>
                  No users found for "<strong>{search}</strong>"
                </div>
              )}
              {!searchLoading && searchResults.length > 0 && (
                <>
                  <div style={{ padding: '10px 16px', borderBottom: '1px solid #f0f0f5', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.06em' }}>USERS</span>
                    <span style={{ fontSize: 11, color: '#9ca3af' }}>{searchResults.length} result{searchResults.length !== 1 ? 's' : ''}</span>
                  </div>
                  {searchResults.map((user, i) => {
                    const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#0ea5e9'];
                    const color = COLORS[(user.userId || i) % COLORS.length];
                    const roleLabel =
                      user.role === 'PLATFORM_ADMIN' ? 'Admin' :
                      user.role === 'BOARD_OWNER' ? 'Owner' : 'Member';
                    const roleBg =
                      user.role === 'PLATFORM_ADMIN' ? { bg: '#fef2f2', color: '#dc2626' } :
                      user.role === 'BOARD_OWNER'    ? { bg: '#fef9c3', color: '#ca8a04' } :
                                                       { bg: '#eef2ff', color: '#6366f1' };
                    return (
                      <div key={user.userId}
                        style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px', borderBottom: i < searchResults.length - 1 ? '1px solid #f7f7f7' : 'none', cursor: 'default', transition: 'background 0.1s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                        onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                        <div style={{ width: 38, height: 38, borderRadius: '50%', background: `linear-gradient(135deg, ${color}, ${color}99)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
                          {user.fullName?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontWeight: 700, fontSize: 13.5, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {user.fullName || '—'}
                            </span>
                            <div style={{ width: 7, height: 7, borderRadius: '50%', background: user.active !== false ? '#10b981' : '#d1d5db', flexShrink: 0 }} title={user.active !== false ? 'Active' : 'Inactive'} />
                          </div>
                          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {user.email}
                          </div>
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: roleBg.bg, color: roleBg.color, flexShrink: 0 }}>
                          {roleLabel}
                        </span>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <div style={{ flex: 1 }} />
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Bell */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button onClick={onBellClick}
            style={{ position: 'relative', width: 36, height: 36, borderRadius: '50%', border: '1.5px solid #e5e7eb', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <BellIcon />
            {unreadCount > 0 && (
              <span style={{ position: 'absolute', top: -3, right: -3, background: '#ef4444', color: '#fff', borderRadius: 999, fontSize: 9, fontWeight: 700, padding: '1px 4px', minWidth: 16, textAlign: 'center' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {showNotif && (
            <div style={{ position: 'absolute', right: 0, top: 44, width: 320, background: '#fff', borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '1px solid #f0f0f7', zIndex: 50 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid #f0f0f7' }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: '#1e1b4b' }}>Notifications</span>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={onMarkAll} style={{ fontSize: 12, color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer' }}>Mark all read</button>
                  <button onClick={onClearRead} disabled={clearingRead} style={{ fontSize: 12, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>{clearingRead ? 'Clearing...' : 'Clear read'}</button>
                </div>
              </div>
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca3af', fontSize: 13 }}>🔔 No notifications</div>
                ) : notifications.slice(0, 20).map(n => (
                  <div key={n.notificationId} onClick={() => onMarkRead(n.notificationId)}
                    style={{ padding: '12px 16px', background: n.isRead ? '#fff' : '#eef2ff', borderBottom: '1px solid #f7f7f7', cursor: 'pointer', display: 'flex', gap: 10 }}>
                    <span style={{ fontSize: 16 }}>{n.type === 'ASSIGNMENT' ? '👤' : n.type === 'COMMENT' ? '💬' : n.type === 'MOVE' ? '↗️' : n.type === 'DUE_DATE' ? '🗓' : '📣'}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#1e1b4b' }}>{n.title}</div>
                      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{n.message}</div>
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 3 }}>{timeAgo(n.createdAt)}</div>
                    </div>
                    <button onClick={(e) => onDeleteNotif(e, n.notificationId)} disabled={deletingNotif === n.notificationId}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#d1d5db', fontSize: 14 }}>🗑</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Avatar + user dropdown */}
        <div ref={userRef} style={{ position: 'relative' }}>
          <button onClick={() => setShowUser(!showUser)}
            style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14 }}>
            {email?.charAt(0)?.toUpperCase()}
          </button>
          {showUser && (
            <div style={{ position: 'absolute', right: 0, top: 44, width: 200, background: '#fff', borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '1px solid #f0f0f7', zIndex: 50, overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f7' }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#1e1b4b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>
              </div>
              <button onClick={() => { navigate('/profile'); setShowUser(false); }} style={{ width: '100%', textAlign: 'left', padding: '10px 16px', background: 'none', border: 'none', fontSize: 13, color: '#374151', cursor: 'pointer' }}>Profile</button>
              {isAdmin && (
                <button onClick={() => { navigate('/admin'); setShowUser(false); }} style={{ width: '100%', textAlign: 'left', padding: '10px 16px', background: 'none', border: 'none', fontSize: 13, color: '#374151', cursor: 'pointer' }}>Admin Panel</button>
              )}
              <button onClick={onLogout} style={{ width: '100%', textAlign: 'left', padding: '10px 16px', background: 'none', border: 'none', fontSize: 13, color: '#ef4444', cursor: 'pointer', borderTop: '1px solid #f0f0f7' }}>Sign Out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopBar;