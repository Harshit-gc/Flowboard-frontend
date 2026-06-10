import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import TopBar from '../components/layout/TopBar';
import Sidebar from '../components/layout/Sidebar';
import { authApi } from '../api/authApi';
import { cardApi } from '../api/cardApi';
import { boardApi } from '../api/boardApi';
import { notificationApi } from '../api/notificationApi';
import { useNotifications, useNotificationHandlers } from '../hooks/useNotifications';
import { useAuth } from '../hooks/useAuth';
import { formatDate, timeAgo, formatDateTime, formatDateTimeFull, formatDateShort } from '../utils/dateUtils';
import { setNotifications } from '../store/notificationSlice';
import { logout } from '../store/authSlice';
import { workspaceApi } from '../api/workspaceApi';
import { NOTIFICATION_TYPE, TYPE_META, PRIORITY_COLORS, STATUS_COLORS } from '../utils/constants';
import CreateUserModal from '../components/modals/admin/CreateUserModal';
import EditUserModal from '../components/modals/admin/EditUserModal';
import SendNotifModal from '../components/modals/admin/SendNotifModal';
import EditWorkspaceModal from '../components/modals/admin/EditWorkspaceModal';
import EditBoardModal from '../components/modals/admin/EditBoardModal';

// ─── Workspaces Tab ───────────────────────────────────────────────────────────
const WorkspacesTab = ({ workspaces, workspacesLoading, onEdit, onDelete }) => {
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');

  const filtered = workspaces.filter(ws => {
    const matchSearch =
      ws.name?.toLowerCase().includes(search.toLowerCase()) ||
      ws.description?.toLowerCase().includes(search.toLowerCase());
    const matchVisibility =
      visibilityFilter === 'all' || ws.visibility === visibilityFilter;
    return matchSearch && matchVisibility;
  });

  const WS_COLORS = ['#6366f1','#f59e0b','#10b981','#ef4444','#8b5cf6','#0ea5e9','#f97316','#14b8a6'];
  const wsColor = (id) => WS_COLORS[(id || 0) % WS_COLORS.length];

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1e1b4b', margin: 0 }}>
          All Workspaces
          {!workspacesLoading && (
            <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 500, color: '#9ca3af' }}>
              ({filtered.length} of {workspaces.length})
            </span>
          )}
        </h2>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <svg style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
            width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search workspaces..."
            style={{ width: '100%', paddingLeft: 36, paddingRight: 12, height: 38, border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, outline: 'none', background: '#fff', boxSizing: 'border-box', color: '#374151' }}
            onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
            onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Visibility filter buttons */}
        {[
          { key: 'all',     label: 'All' },
          { key: 'PUBLIC',  label: '🌐 Public' },
          { key: 'PRIVATE', label: '🔒 Private' },
        ].map(f => (
          <button key={f.key} onClick={() => setVisibilityFilter(f.key)}
            style={{
              padding: '7px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
              border: visibilityFilter === f.key ? 'none' : '1.5px solid #e5e7eb',
              background: visibilityFilter === f.key ? '#6366f1' : '#fff',
              color: visibilityFilter === f.key ? '#fff' : '#6b7280',
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, overflow: 'hidden' }}>

        {/* Table Header */}
        <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 2fr 1fr 1fr 1fr', padding: '12px 20px', background: '#fafafa', borderBottom: '1px solid #f0f0f7' }}>
          {['Workspace', 'Description', 'Visibility', 'Members', 'Actions'].map((h, i) => (
            <div key={h} style={{ fontSize: 12, fontWeight: 700, color: i === 0 ? '#6366f1' : '#9ca3af', letterSpacing: '0.03em' }}>
              {h}
            </div>
          ))}
        </div>

        {/* Loading */}
        {workspacesLoading ? (
          <div style={{ padding: 20 }}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} style={{ height: 52, background: '#f0f0f7', borderRadius: 10, marginBottom: 10 }} />
            ))}
          </div>

        /* Empty */
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '56px 0', color: '#9ca3af' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              {workspaces.length === 0 ? 'No workspaces found' : 'No workspaces match your filter'}
            </div>
          </div>

        /* Rows */
        ) : filtered.map((ws, i) => {
          const color = wsColor(ws.workspaceId);
          return (
            <div key={ws.workspaceId}
              style={{ display: 'grid', gridTemplateColumns: '2.5fr 2fr 1fr 1fr 1fr', padding: '14px 20px', borderBottom: i < filtered.length - 1 ? '1px solid #f7f7f7' : 'none', alignItems: 'center', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

              {/* Workspace name + icon */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
                    <circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/>
                    <circle cx="8" cy="16" r="2"/><circle cx="16" cy="16" r="2"/>
                  </svg>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#1e1b4b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ws.name}
                  </div>
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 1 }}>
                    ID #{ws.workspaceId}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div style={{ fontSize: 13, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 12 }}>
                {ws.description || <span style={{ color: '#d1d5db', fontStyle: 'italic' }}>No description</span>}
              </div>

              {/* Visibility */}
              <div>
                <span style={{
                  fontSize: 12, padding: '3px 10px', borderRadius: 20, fontWeight: 600,
                  background: ws.visibility === 'PUBLIC' ? '#f0fdf4' : '#f3f4f6',
                  color: ws.visibility === 'PUBLIC' ? '#16a34a' : '#6b7280',
                  border: `1px solid ${ws.visibility === 'PUBLIC' ? '#bbf7d0' : '#e5e7eb'}`,
                }}>
                  {ws.visibility === 'PUBLIC' ? '🌐 Public' : '🔒 Private'}
                </span>
              </div>

              {/* Member count */}
              <div style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>
                {ws.memberCount != null
                  ? <span>{ws.memberCount} member{ws.memberCount !== 1 ? 's' : ''}</span>
                  : <span style={{ color: '#d1d5db' }}>—</span>}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* Edit button */}
                <button
                  onClick={() => onEdit(ws)}
                  title="Edit workspace"
                  style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #c7d2fe', background: '#eef2ff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#e0e7ff'}
                  onMouseLeave={e => e.currentTarget.style.background = '#eef2ff'}>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#6366f1" strokeWidth="2">
                    <path strokeLinecap="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                  </svg>
                </button>

                {/* Delete button */}
                <button
                  onClick={() => onDelete(ws.workspaceId, ws.name)}
                  title="Delete workspace"
                  style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #fecaca', background: '#fef2f2', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fef2f2'}>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#dc2626" strokeWidth="2">
                    <path strokeLinecap="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                  </svg>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Overview Tab ─────────────────────────────────────────────────────────────
const OverviewTab = ({ users, overdueCards, setActiveTab, boards, workspaces, allCards, allCardsLoading, boardsLoading, workspacesLoading, onExportReport }) => {
  const totalUsers     = users.length;
  const activeUsers    = users.filter(u => u.active).length;
  const suspendedUsers = users.filter(u => !u.active).length;
  const recentUsers    = [...users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);

  const totalWorkspaces  = workspaces.length;
  const publicWorkspaces = workspaces.filter(w => w.visibility === 'PUBLIC').length;
  const privateWorkspaces= workspaces.filter(w => w.visibility === 'PRIVATE').length;

  const totalBoards  = boards.length;
  const openBoards   = boards.filter(b => !b.closed).length;
  const closedBoards = boards.filter(b => b.closed).length;

  const totalCards   = allCards.length;
  const isOverdue = (card) => {
    if (!card.dueDate) return false;
    return new Date(card.dueDate.split('T')[0]) < new Date(new Date().toDateString());
  };
  const overdueCount = allCards.filter(isOverdue).length;

  const statusCounts = {
    TO_DO:       allCards.filter(c => c.status === 'TO_DO').length,
    IN_PROGRESS: allCards.filter(c => c.status === 'IN_PROGRESS').length,
    IN_REVIEW:   allCards.filter(c => c.status === 'IN_REVIEW').length,
    DONE:        allCards.filter(c => c.status === 'DONE').length,
  };

  const priorityCounts = {
    LOW:      allCards.filter(c => c.priority === 'LOW').length,
    MEDIUM:   allCards.filter(c => c.priority === 'MEDIUM').length,
    HIGH:     allCards.filter(c => c.priority === 'HIGH').length,
    CRITICAL: allCards.filter(c => c.priority === 'CRITICAL').length,
  };

  const STATUS_META = [
    { key: 'TO_DO',       label: 'To Do',       color: '#6366f1', bg: '#eef2ff' },
    { key: 'IN_PROGRESS', label: 'In Progress',  color: '#ca8a04', bg: '#fefce8' },
    { key: 'IN_REVIEW',   label: 'In Review',    color: '#0ea5e9', bg: '#f0f9ff' },
    { key: 'DONE',        label: 'Done',         color: '#16a34a', bg: '#f0fdf4' },
  ];

  const PRIORITY_META = [
    { key: 'LOW',      label: 'Low',      color: '#16a34a', bg: '#f0fdf4' },
    { key: 'MEDIUM',   label: 'Medium',   color: '#ca8a04', bg: '#fefce8' },
    { key: 'HIGH',     label: 'High',     color: '#ea580c', bg: '#fff7ed' },
    { key: 'CRITICAL', label: 'Critical', color: '#dc2626', bg: '#fef2f2' },
  ];

  const maxStatus   = Math.max(...Object.values(statusCounts), 1);
  const maxPriority = Math.max(...Object.values(priorityCounts), 1);

  const StatCard = ({ label, value, color, sub, onClick, loading }) => (
    <div onClick={onClick}
      style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, padding: '20px 24px', cursor: onClick ? 'pointer' : 'default', transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => { if (onClick) e.currentTarget.style.boxShadow = '0 4px 16px rgba(99,102,241,0.10)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}>
      <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 8, fontWeight: 500 }}>{label}</div>
      {loading ? (
        <div style={{ height: 36, width: 60, background: '#f0f0f7', borderRadius: 8 }} />
      ) : (
        <div style={{ fontSize: 32, fontWeight: 800, color: color || '#1e1b4b' }}>{value}</div>
      )}
      {sub && !loading && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{sub}</div>}
    </div>
  );

  return (
    <div>
      {/* ── Header with Export button ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1e1b4b', margin: 0 }}>Platform Analytics</h2>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '4px 0 0' }}>Live snapshot of your FlowBoard platform</p>
        </div>
        <button
          onClick={onExportReport}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: '#1e1b4b', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 8px rgba(30,27,75,0.2)' }}
          onMouseEnter={e => e.currentTarget.style.background = '#2d2a6e'}
          onMouseLeave={e => e.currentTarget.style.background = '#1e1b4b'}>
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3"/>
          </svg>
          Export CSV Report
        </button>
      </div>

      {/* ── Section 1: User Stats ── */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.06em', marginBottom: 12 }}>USERS</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          <StatCard label="Total Users"     value={totalUsers}     color="#1e1b4b" onClick={() => setActiveTab('Users')} />
          <StatCard label="Active Users"    value={activeUsers}    color="#16a34a" onClick={() => setActiveTab('Users')} />
          <StatCard label="Suspended Users" value={suspendedUsers} color="#dc2626" onClick={() => setActiveTab('Users')} />
        </div>
      </div>

      {/* ── Section 2: Workspace + Board + Card Stats ── */}
      <div style={{ marginBottom: 10, marginTop: 24 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.06em', marginBottom: 12 }}>PLATFORM</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          <StatCard label="Total Workspaces" value={totalWorkspaces} color="#8b5cf6"
            sub={`${publicWorkspaces} public · ${privateWorkspaces} private`}
            loading={workspacesLoading} onClick={() => setActiveTab('Workspaces')} />
          <StatCard label="Total Boards" value={totalBoards} color="#0ea5e9"
            sub={`${openBoards} open · ${closedBoards} closed`}
            loading={boardsLoading} onClick={() => setActiveTab('Boards')} />
          <StatCard label="Total Cards" value={totalCards} color="#f59e0b"
            sub={`across all boards`}
            loading={allCardsLoading} onClick={() => setActiveTab('Cards')} />
          <StatCard label="Overdue Cards" value={overdueCount} color="#dc2626"
            sub="past due date"
            loading={allCardsLoading} onClick={() => setActiveTab('Cards')} />
        </div>
      </div>

      {/* ── Section 3: Charts ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 24, marginBottom: 24 }}>

        {/* Card Status Bar Chart */}
        <div style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, padding: '20px 24px' }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#1e1b4b', marginBottom: 4 }}>Cards by Status</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 20 }}>Distribution across all boards</div>
          {allCardsLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[1,2,3,4].map(i => <div key={i} style={{ height: 36, background: '#f0f0f7', borderRadius: 8 }} />)}
            </div>
          ) : totalCards === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca3af', fontSize: 13 }}>No cards yet</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {STATUS_META.map(s => {
                const count = statusCounts[s.key];
                const pct   = totalCards > 0 ? Math.round((count / totalCards) * 100) : 0;
                const barW  = maxStatus > 0 ? (count / maxStatus) * 100 : 0;
                return (
                  <div key={s.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{s.label}</span>
                      <span style={{ fontSize: 12, color: '#9ca3af' }}>{count} <span style={{ color: s.color, fontWeight: 700 }}>({pct}%)</span></span>
                    </div>
                    <div style={{ height: 10, background: '#f3f4f6', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${barW}%`, background: s.color, borderRadius: 999, transition: 'width 0.6s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Card Priority Bar Chart */}
        <div style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, padding: '20px 24px' }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#1e1b4b', marginBottom: 4 }}>Cards by Priority</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 20 }}>Urgency breakdown across platform</div>
          {allCardsLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[1,2,3,4].map(i => <div key={i} style={{ height: 36, background: '#f0f0f7', borderRadius: 8 }} />)}
            </div>
          ) : totalCards === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#9ca3af', fontSize: 13 }}>No cards yet</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {PRIORITY_META.map(p => {
                const count = priorityCounts[p.key];
                const pct   = totalCards > 0 ? Math.round((count / totalCards) * 100) : 0;
                const barW  = maxPriority > 0 ? (count / maxPriority) * 100 : 0;
                return (
                  <div key={p.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{p.label}</span>
                      <span style={{ fontSize: 12, color: '#9ca3af' }}>{count} <span style={{ color: p.color, fontWeight: 700 }}>({pct}%)</span></span>
                    </div>
                    <div style={{ height: 10, background: '#f3f4f6', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${barW}%`, background: p.color, borderRadius: 999, transition: 'width 0.6s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Section 4: Recent Users ── */}
      <div style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #f0f0f7', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#1e1b4b' }}>Recent Users</span>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>Last {recentUsers.length} joined</span>
        </div>
        <div>
          {recentUsers.map((user, i) => (
            <div key={user.userId} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 24px', borderBottom: i < recentUsers.length - 1 ? '1px solid #f7f7f7' : 'none' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                {user.fullName?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#1e1b4b' }}>{user.fullName}</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>{user.email}</div>
              </div>
              <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 20, background: '#eef2ff', color: '#6366f1', fontWeight: 600 }}>
                {user.role === 'PLATFORM_ADMIN' ? 'Admin' : user.role === 'BOARD_OWNER' ? 'Owner' : 'Member'}
              </span>
              <div style={{ fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                {user.createdAt ? formatDate(user.createdAt) : '—'}
              </div>
            </div>
          ))}
          {recentUsers.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca3af' }}>No users yet</div>
          )}
        </div>
        <div style={{ padding: '14px 24px', borderTop: '1px solid #f0f0f7', textAlign: 'center' }}>
          <button onClick={() => setActiveTab('Users')}
            style={{ color: '#6366f1', background: 'none', border: 'none', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
            View all users →
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Users Tab ────────────────────────────────────────────────────────────────
const UsersTab = ({ users, onReactivate, onDelete, onAddUser, onDeactivate, onEdit }) => {
  const [search, setSearch] = useState('');
  const filtered = users.filter(u =>
    u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1e1b4b', margin: 0 }}>Users</h2>
        <button onClick={onAddUser}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 8px rgba(99,102,241,0.25)' }}>
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="3"><path strokeLinecap="round" d="M12 5v14M5 12h14"/></svg>
          Create User
        </button>
      </div>
        
      {/* Search bar */}
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <svg style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
          width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35"/>
        </svg>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          style={{ width: '100%', paddingLeft: 36, paddingRight: 12, height: 38, border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, outline: 'none', background: '#fff', boxSizing: 'border-box', color: '#374151' }}
          onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
          onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
        />
      </div>

      <div style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, overflow: 'hidden' }}>
        {/* Table header */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr', padding: '12px 20px', background: '#fafafa', borderBottom: '1px solid #f0f0f7' }}>
          {['User', 'Email', 'Role', 'Status', 'Actions'].map((h, i) => (
            <div key={h} style={{ fontSize: 12, fontWeight: 700, color: i === 0 ? '#6366f1' : '#9ca3af', letterSpacing: '0.03em' }}>{h}</div>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca3af' }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>👥</div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>No users found</div>
          </div>
        ) : filtered.map((user, i) => (
          <div key={user.userId}
            style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr', padding: '14px 20px', borderBottom: i < filtered.length - 1 ? '1px solid #f7f7f7' : 'none', alignItems: 'center' }}
            onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

            {/* User */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                {user.fullName?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <span style={{ fontWeight: 600, fontSize: 13, color: '#1e1b4b' }}>{user.fullName}</span>
            </div>

            {/* Email */}
            <div style={{ fontSize: 13, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div>

            {/* Role */}
            <div style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>
              {user.role === 'PLATFORM_ADMIN' ? 'Admin' : user.role === 'BOARD_OWNER' ? 'Owner' : 'Member'}
            </div>

            {/* Status */}
            <div>
              <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 20, fontWeight: 600, background: user.active ? '#f0fdf4' : '#fef2f2', color: user.active ? '#16a34a' : '#dc2626', border: `1px solid ${user.active ? '#bbf7d0' : '#fecaca'}` }}>
                {user.active ? 'Active' : 'Suspended'}
              </span>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {!user.active ? (
                <button onClick={() => onReactivate(user.userId)} title="Reactivate"
                  style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #bbf7d0', background: '#f0fdf4', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="2.5"><path strokeLinecap="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                </button>
              ) : (
                <button onClick={() => onDeactivate(user.userId)} title="Deactivate"
                  style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #fed7aa', background: '#fff7ed', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#ea580c" strokeWidth="2"><path strokeLinecap="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
                </button>
              )}
              <button onClick={() => onEdit(user)} title="Edit"
                style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #c7d2fe', background: '#eef2ff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#6366f1" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.293-6.293a1 1 0 011.414 0l1.586 1.586a1 1 0 010 1.414L12 16H9v-3z"/></svg>
              </button>
              <button onClick={() => onDelete(user.userId)} title="Delete"
                style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #fecaca', background: '#fef2f2', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#dc2626" strokeWidth="2"><path strokeLinecap="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Boards Tab ───────────────────────────────────────────────────────────────
const BoardsTab = ({ boards, boardsLoading, onClose, onReopen, onDelete, onEdit }) => {
  const [search, setSearch]           = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [statusFilter, setStatusFilter]         = useState('all');

  const filtered = boards.filter(board => {
    const matchSearch =
      board.name?.toLowerCase().includes(search.toLowerCase()) ||
      board.workspaceName?.toLowerCase().includes(search.toLowerCase());
    const matchVisibility =
      visibilityFilter === 'all' || board.visibility === visibilityFilter;
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'open'   && !board.closed) ||
      (statusFilter === 'closed' &&  board.closed);
    return matchSearch && matchVisibility && matchStatus;
  });

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <h2 style={{ fontSize:20, fontWeight:800, color:'#1e1b4b', margin:0 }}>
          All Boards
          {!boardsLoading && (
            <span style={{ marginLeft:10, fontSize:14, fontWeight:500, color:'#9ca3af' }}>
              ({filtered.length} of {boards.length})
            </span>
          )}
        </h2>
      </div>

      {/* Filters row */}
      <div style={{ display:'flex', gap:10, marginBottom:18, flexWrap:'wrap', alignItems:'center' }}>

        {/* Search */}
        <div style={{ position:'relative', flex:1, minWidth:220 }}>
          <svg style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)' }}
            width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#9ca3af" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by board or workspace name..."
            style={{ width:'100%', paddingLeft:36, paddingRight:12, height:38, border:'1.5px solid #e5e7eb', borderRadius:9, fontSize:13, outline:'none', background:'#fff', boxSizing:'border-box', color:'#374151' }}
            onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
            onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Visibility filter */}
        {[
          { key:'all',     label:'All Visibility' },
          { key:'PUBLIC',  label:'🌐 Public' },
          { key:'PRIVATE', label:'🔒 Private' },
        ].map(f => (
          <button key={f.key} onClick={() => setVisibilityFilter(f.key)}
            style={{ padding:'7px 14px', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer', whiteSpace:'nowrap',
              border: visibilityFilter === f.key ? 'none' : '1.5px solid #e5e7eb',
              background: visibilityFilter === f.key ? '#6366f1' : '#fff',
              color: visibilityFilter === f.key ? '#fff' : '#6b7280',
            }}>
            {f.label}
          </button>
        ))}

        {/* Status filter */}
        {[
          { key:'all',    label:'All Status' },
          { key:'open',   label:'✅ Open' },
          { key:'closed', label:'🔒 Closed' },
        ].map(f => (
          <button key={f.key} onClick={() => setStatusFilter(f.key)}
            style={{ padding:'7px 14px', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer', whiteSpace:'nowrap',
              border: statusFilter === f.key ? 'none' : '1.5px solid #e5e7eb',
              background: statusFilter === f.key ? '#1e1b4b' : '#fff',
              color: statusFilter === f.key ? '#fff' : '#6b7280',
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background:'#fff', border:'1px solid #f0f0f7', borderRadius:14, overflow:'hidden' }}>

        {/* Table header */}
        <div style={{ display:'grid', gridTemplateColumns:'2fr 2fr 1fr 1fr 1fr', padding:'12px 20px', background:'#fafafa', borderBottom:'1px solid #f0f0f7' }}>
          {['Board', 'Workspace', 'Visibility', 'Status', 'Actions'].map((h, i) => (
            <div key={h} style={{ fontSize:12, fontWeight:700, color: i === 0 ? '#6366f1' : '#9ca3af', letterSpacing:'0.03em' }}>{h}</div>
          ))}
        </div>

        {/* Loading */}
        {boardsLoading ? (
          <div style={{ padding:20 }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ height:52, background:'#f0f0f7', borderRadius:10, marginBottom:10 }}/>
            ))}
          </div>

        /* Empty */
        ) : filtered.length === 0 ? (
          <div style={{ textAlign:'center', padding:'56px 0', color:'#9ca3af' }}>
            <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
            <div style={{ fontWeight:600, fontSize:14 }}>
              {boards.length === 0 ? 'No boards found' : 'No boards match your filter'}
            </div>
          </div>

        /* Rows */
        ) : filtered.map((board, i) => (
          <div key={board.boardId}
            style={{ display:'grid', gridTemplateColumns:'2fr 2fr 1fr 1fr 1fr', padding:'14px 20px', borderBottom: i < filtered.length - 1 ? '1px solid #f7f7f7' : 'none', alignItems:'center', transition:'background 0.1s' }}
            onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

            {/* Board name */}
            <div style={{ display:'flex', alignItems:'center', gap:10, minWidth:0 }}>
              <div style={{ width:34, height:34, borderRadius:9, background:'#eef2ff', display:'flex', alignItems:'center', justifyContent:'center', color:'#6366f1', fontWeight:800, fontSize:13, flexShrink:0 }}>
                {board.name?.charAt(0)?.toUpperCase()}
              </div>
              <div style={{ minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:13, color:'#1e1b4b', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                  {board.name}
                </div>
                <div style={{ fontSize:11, color:'#9ca3af', marginTop:1 }}>ID #{board.boardId}</div>
              </div>
            </div>

            {/* Workspace name */}
            <div style={{ fontSize:13, color:'#6b7280', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', paddingRight:12 }}>
              {board.workspaceName
                ? board.workspaceName
                : <span style={{ color:'#d1d5db', fontStyle:'italic' }}>—</span>}
            </div>

            {/* Visibility */}
            <div>
              <span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, fontWeight:600,
                background: board.visibility === 'PUBLIC' ? '#f0fdf4' : '#f3f4f6',
                color:      board.visibility === 'PUBLIC' ? '#16a34a' : '#6b7280',
                border:    `1px solid ${board.visibility === 'PUBLIC' ? '#bbf7d0' : '#e5e7eb'}`,
              }}>
                {board.visibility === 'PUBLIC' ? '🌐 Public' : '🔒 Private'}
              </span>
            </div>

            {/* Status */}
            <div>
              <span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, fontWeight:600,
                background: board.closed ? '#fef2f2' : '#f0fdf4',
                color:      board.closed ? '#dc2626' : '#16a34a',
                border:    `1px solid ${board.closed ? '#fecaca' : '#bbf7d0'}`,
              }}>
                {board.closed ? 'Closed' : 'Open'}
              </span>
            </div>

            {/* Actions */}
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>

              {/* Edit button */}
              <button onClick={() => onEdit(board)} title="Edit board"
                style={{ width:28, height:28, borderRadius:7, border:'1px solid #c7d2fe', background:'#eef2ff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}
                onMouseEnter={e => e.currentTarget.style.background = '#e0e7ff'}
                onMouseLeave={e => e.currentTarget.style.background = '#eef2ff'}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#6366f1" strokeWidth="2">
                  <path strokeLinecap="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                </svg>
              </button>

              {/* Close / Reopen button */}
              {board.closed ? (
                <button onClick={() => onReopen(board.boardId)} title="Reopen board"
                  style={{ fontSize:11, padding:'4px 9px', borderRadius:7, border:'1px solid #c7d2fe', background:'#eef2ff', color:'#6366f1', cursor:'pointer', fontWeight:600, whiteSpace:'nowrap' }}>
                  Reopen
                </button>
              ) : (
                <button onClick={() => onClose(board.boardId)} title="Close board"
                  style={{ fontSize:11, padding:'4px 9px', borderRadius:7, border:'1px solid #fed7aa', background:'#fff7ed', color:'#ea580c', cursor:'pointer', fontWeight:600, whiteSpace:'nowrap' }}>
                  Close
                </button>
              )}

              {/* Delete button */}
              <button onClick={() => onDelete(board.boardId)} title="Delete board"
                style={{ width:28, height:28, borderRadius:7, border:'1px solid #fecaca', background:'#fef2f2', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}
                onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
                onMouseLeave={e => e.currentTarget.style.background = '#fef2f2'}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#dc2626" strokeWidth="2">
                  <path strokeLinecap="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Cards Tab ────────────────────────────────────────────────────────────────
const CardsTab = ({ allCards, allCardsLoading, showOnlyOverdue, setShowOnlyOverdue }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const isOverdue = (card) => {
    if (!card.dueDate) return false;
    return new Date(card.dueDate.split('T')[0]) < new Date(new Date().toDateString());
  };

  const filtered = allCards.filter(card => {
    if (showOnlyOverdue && !isOverdue(card)) return false;
    const matchSearch = card.title?.toLowerCase().includes(search.toLowerCase()) ||
      card.boardName?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || card.status === statusFilter;
    const matchPriority = priorityFilter === 'all' || card.priority === priorityFilter;
    return matchSearch && matchStatus && matchPriority;
  });

  const overdueCount = allCards.filter(isOverdue).length;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1e1b4b', margin: 0 }}>
          All Cards
          {!allCardsLoading && (
            <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 500, color: '#9ca3af' }}>
              ({filtered.length} of {allCards.length})
            </span>
          )}
        </h2>
        {/* Overdue toggle button */}
        <button
          onClick={() => setShowOnlyOverdue(p => !p)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '8px 16px', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer',
            border: showOnlyOverdue ? 'none' : '1.5px solid #fecaca',
            background: showOnlyOverdue ? '#dc2626' : '#fef2f2',
            color: showOnlyOverdue ? '#fff' : '#dc2626',
            transition: 'all 0.15s',
          }}>
          ⚠️ {showOnlyOverdue ? 'Showing Overdue Only' : `View Overdue (${overdueCount})`}
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <svg style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
            width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by title or board..."
            style={{ width: '100%', paddingLeft: 36, paddingRight: 12, height: 38, border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, outline: 'none', background: '#fff', boxSizing: 'border-box', color: '#374151' }}
            onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
            onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Status filter */}
        {[
          { key: 'all', label: 'All Status' },
          { key: 'TO_DO', label: 'To Do' },
          { key: 'IN_PROGRESS', label: 'In Progress' },
          { key: 'IN_REVIEW', label: 'In Review' },
          { key: 'DONE', label: 'Done' },
        ].map(f => (
          <button key={f.key} onClick={() => setStatusFilter(f.key)}
            style={{
              padding: '7px 13px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
              border: statusFilter === f.key ? 'none' : '1.5px solid #e5e7eb',
              background: statusFilter === f.key ? '#6366f1' : '#fff',
              color: statusFilter === f.key ? '#fff' : '#6b7280',
            }}>
            {f.label}
          </button>
        ))}

        {/* Priority filter */}
        {[
          { key: 'all', label: 'All Priority' },
          { key: 'LOW', label: 'Low' },
          { key: 'MEDIUM', label: 'Medium' },
          { key: 'HIGH', label: 'High' },
          { key: 'CRITICAL', label: 'Critical' },
        ].map(f => (
          <button key={f.key} onClick={() => setPriorityFilter(f.key)}
            style={{
              padding: '7px 13px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
              border: priorityFilter === f.key ? 'none' : '1.5px solid #e5e7eb',
              background: priorityFilter === f.key ? '#1e1b4b' : '#fff',
              color: priorityFilter === f.key ? '#fff' : '#6b7280',
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, overflow: 'hidden' }}>
        {/* Table Header */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1.5fr 1fr', padding: '12px 20px', background: '#fafafa', borderBottom: '1px solid #f0f0f7' }}>
          {['Title', 'Board', 'Status', 'Priority', 'Assignee', 'Due Date'].map((h, i) => (
            <div key={h} style={{ fontSize: 12, fontWeight: 700, color: i === 0 ? '#6366f1' : '#9ca3af', letterSpacing: '0.03em' }}>{h}</div>
          ))}
        </div>

        {/* Loading */}
        {allCardsLoading ? (
          <div style={{ padding: 20 }}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} style={{ height: 52, background: '#f0f0f7', borderRadius: 10, marginBottom: 10 }} />
            ))}
          </div>

        /* Empty */
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '56px 0', color: '#9ca3af' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>
              {showOnlyOverdue ? '🎉' : '📋'}
            </div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>
              {showOnlyOverdue ? 'No overdue cards!' : allCards.length === 0 ? 'No cards found' : 'No cards match your filter'}
            </div>
          </div>

        /* Rows */
        ) : filtered.map((card, i) => {
          const overdue = isOverdue(card);
          const statusStyle = STATUS_COLORS[card.status] || { bg: '#f3f4f6', color: '#6b7280' };
          const priorityStyle = PRIORITY_COLORS[card.priority] || { bg: '#f3f4f6', color: '#6b7280' };

          return (
            <div key={card.cardId}
              style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 1.5fr 1fr', padding: '13px 20px', borderBottom: i < filtered.length - 1 ? '1px solid #f7f7f7' : 'none', alignItems: 'center', background: overdue ? '#fff9f9' : 'transparent', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = overdue ? '#fef2f2' : '#fafafa'}
              onMouseLeave={e => e.currentTarget.style.background = overdue ? '#fff9f9' : 'transparent'}>

              {/* Title */}
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: '#1e1b4b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {card.title}
                  </span>
                  {overdue && (
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 20, padding: '1px 6px', flexShrink: 0 }}>
                      OVERDUE
                    </span>
                  )}
                </div>
              </div>

              {/* Board */}
              <div style={{ fontSize: 12, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {card.boardName || <span style={{ color: '#d1d5db', fontStyle: 'italic' }}>—</span>}
              </div>

              {/* Status */}
              <div>
                {card.status ? (
                  <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 20, fontWeight: 600, background: statusStyle.bg, color: statusStyle.color }}>
                    {card.status.replace(/_/g, ' ')}
                  </span>
                ) : <span style={{ color: '#d1d5db' }}>—</span>}
              </div>

              {/* Priority */}
              <div>
                {card.priority ? (
                  <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 20, fontWeight: 600, background: priorityStyle.bg, color: priorityStyle.color }}>
                    {card.priority}
                  </span>
                ) : <span style={{ color: '#d1d5db' }}>—</span>}
              </div>

              {/* Assignee */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                {card.assigneeName ? (
                  <>
                    <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 10, flexShrink: 0 }}>
                      {card.assigneeName.charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontSize: 12, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}>
                      {card.assigneeName}
                    </span>
                  </>
                ) : <span style={{ fontSize: 12, color: '#d1d5db' }}>—</span>}
              </div>

              {/* Due Date */}
              <div style={{ fontSize: 12, color: overdue ? '#dc2626' : '#6b7280', fontWeight: overdue ? 700 : 400 }}>
                {card.dueDate ? card.dueDate.split('T')[0] : <span style={{ color: '#d1d5db' }}>—</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── All Notifications Tab ────────────────────────────────────────────────────
const AllNotifsTab = ({ allNotifications, notifsLoading, onRefresh, users = [] }) => {
  const [typeFilter, setTypeFilter] = useState('all');
  const [readFilter, setReadFilter] = useState('all');
  const [search, setSearch] = useState('');
 
  const filtered = allNotifications.filter(n => {
    const matchType = typeFilter === 'all' || n.type === typeFilter;
    const matchRead =
      readFilter === 'all' ||
      (readFilter === 'read' && n.isRead) ||
      (readFilter === 'unread' && !n.isRead);
    const matchSearch =
      !search.trim() ||
      n.title?.toLowerCase().includes(search.toLowerCase()) ||
      n.message?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchRead && matchSearch;
  });
 
  // Count per type for badges
  const typeCounts = allNotifications.reduce((acc, n) => {
    acc[n.type] = (acc[n.type] || 0) + 1;
    return acc;
  }, {});
 
  return (
    <div>
      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1e1b4b', margin: 0 }}>
          All Notifications
          {!notifsLoading && (
            <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 500, color: '#9ca3af' }}>
              ({filtered.length} of {allNotifications.length})
            </span>
          )}
        </h2>
        <button
          onClick={onRefresh}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', border: '1.5px solid #e5e7eb', borderRadius: 8, background: '#fff', color: '#6366f1', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
          ↻ Refresh
        </button>
      </div>
 
      {/* ── Filters ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
 
        {/* Row 1: Search + Read status */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <svg style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#9ca3af" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by title or message..."
              style={{ width: '100%', paddingLeft: 36, paddingRight: 12, height: 38, border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, outline: 'none', background: '#fff', boxSizing: 'border-box', color: '#374151' }}
              onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
              onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
            />
          </div>
 
          {/* Read status filter */}
          {[
            { key: 'all',    label: 'All' },
            { key: 'unread', label: '🔴 Unread' },
            { key: 'read',   label: '✅ Read' },
          ].map(f => (
            <button key={f.key} onClick={() => setReadFilter(f.key)}
              style={{
                padding: '7px 15px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
                border: readFilter === f.key ? 'none' : '1.5px solid #e5e7eb',
                background: readFilter === f.key ? '#1e1b4b' : '#fff',
                color: readFilter === f.key ? '#fff' : '#6b7280',
                transition: 'all 0.15s',
              }}>
              {f.label}
            </button>
          ))}
        </div>
 
        {/* Row 2: Type filter chips */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', marginRight: 2 }}>Type:</span>
 
          {/* "All" chip */}
          <button
            onClick={() => setTypeFilter('all')}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: 'pointer',
              border: typeFilter === 'all' ? 'none' : '1.5px solid #e5e7eb',
              background: typeFilter === 'all' ? '#6366f1' : '#fff',
              color: typeFilter === 'all' ? '#fff' : '#6b7280',
              transition: 'all 0.15s',
            }}>
            All
            <span style={{
              fontSize: 10, fontWeight: 700,
              background: typeFilter === 'all' ? 'rgba(255,255,255,0.25)' : '#f3f4f6',
              color: typeFilter === 'all' ? '#fff' : '#6b7280',
              borderRadius: 999, padding: '1px 6px',
            }}>
              {allNotifications.length}
            </span>
          </button>
 
          {/* One chip per type */}
          {Object.values(NOTIFICATION_TYPE).map(type => {
            const meta = TYPE_META[type];
            const active = typeFilter === type;
            const count = typeCounts[type] || 0;
            return (
              <button
                key={type}
                onClick={() => setTypeFilter(active ? 'all' : type)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '5px 13px', borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                  border: active ? 'none' : `1.5px solid ${meta.border}`,
                  background: active ? meta.color : meta.bg,
                  color: active ? '#fff' : meta.color,
                  transition: 'all 0.15s',
                  opacity: count === 0 ? 0.45 : 1,
                }}>
                <span style={{ fontSize: 13 }}>{meta.emoji}</span>
                {meta.label}
                <span style={{
                  fontSize: 10, fontWeight: 700,
                  background: active ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.08)',
                  borderRadius: 999, padding: '1px 6px',
                  color: active ? '#fff' : meta.color,
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
 
      {/* ── Table ── */}
      <div style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, overflow: 'hidden' }}>
 
        {notifsLoading ? (
          <div style={{ padding: 20 }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ height: 52, background: '#f0f0f7', borderRadius: 10, marginBottom: 10 }} />
            ))}
          </div>
 
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '56px 0', color: '#9ca3af' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>
              {typeFilter !== 'all' ? TYPE_META[typeFilter]?.emoji : '🔔'}
            </div>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#6b7280', marginBottom: 4 }}>
              No {typeFilter !== 'all' ? TYPE_META[typeFilter]?.label : ''} notifications
            </div>
            {(typeFilter !== 'all' || readFilter !== 'all' || search) && (
              <button
                onClick={() => { setTypeFilter('all'); setReadFilter('all'); setSearch(''); }}
                style={{ marginTop: 8, fontSize: 12, color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                Clear filters
              </button>
            )}
          </div>
 
        ) : (
          <>
            {/* Table header */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr 2.2fr 1.5fr 0.9fr 1.1fr', padding: '12px 20px', background: '#fafafa', borderBottom: '1px solid #f0f0f7' }}>
              {['Type', 'Title', 'Message', 'Recipient', 'Status', 'Sent At'].map((h, i) => (
                <div key={h} style={{ fontSize: 12, fontWeight: 700, color: i === 0 ? '#6366f1' : '#9ca3af', letterSpacing: '0.03em' }}>{h}</div>
              ))}
            </div>
 
            {/* Rows */}
            {filtered.map((n, i) => {
              const meta = TYPE_META[n.type] || { emoji: '📣', label: n.type, color: '#6b7280', bg: '#f3f4f6', border: '#e5e7eb' };
              return (
                <div key={n.notificationId}
                  style={{
                    display: 'grid', gridTemplateColumns: '1.2fr 1.8fr 2.2fr 1.5fr 0.9fr 1.1fr',
                    padding: '13px 20px',
                    borderBottom: i < filtered.length - 1 ? '1px solid #f7f7f7' : 'none',
                    alignItems: 'center',
                    background: !n.isRead ? '#eef2ff22' : 'transparent',
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                  onMouseLeave={e => e.currentTarget.style.background = !n.isRead ? '#eef2ff22' : 'transparent'}>
 
                  {/* Type chip */}
                  <div>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      fontSize: 11, padding: '3px 9px', borderRadius: 20, fontWeight: 700,
                      background: meta.bg, color: meta.color, border: `1px solid ${meta.border}`,
                    }}>
                      {meta.emoji} {meta.label}
                    </span>
                  </div>
 
                  {/* Title */}
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#1e1b4b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 8 }}>
                    {n.title}
                  </div>
 
                  {/* Message */}
                  <div style={{ fontSize: 12, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 8 }}>
                    {n.message}
                  </div>
 
                  {/* Recipient */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    {(() => {
                      const recipient = users.find(u => u.userId === n.recipientId);
                      return recipient ? (
                        <>
                          <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 9, flexShrink: 0 }}>
                            {recipient.fullName?.charAt(0)?.toUpperCase()}
                          </div>
                          <span style={{ fontSize: 12, color: '#374151', fontWeight: 500, whiteSpace: 'nowrap' }}>
                            {recipient.fullName}
                          </span>
                        </>
                      ) : (
                        <span style={{ background: '#f3f4f6', color: '#9ca3af', padding: '2px 8px', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
                          User #{n.recipientId}
                        </span>
                      );
                    })()}
                  </div>
 
                  {/* Read status */}
                  <div>
                    <span style={{
                      fontSize: 12, padding: '3px 10px', borderRadius: 20, fontWeight: 600,
                      background: n.isRead ? '#f0fdf4' : '#fef2f2',
                      color: n.isRead ? '#16a34a' : '#dc2626',
                      border: `1px solid ${n.isRead ? '#bbf7d0' : '#fecaca'}`,
                    }}>
                      {n.isRead ? 'Read' : 'Unread'}
                    </span>
                  </div>
 
                  <div style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                    {n.createdAt ? formatDateTime(n.createdAt) : '—'}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
};

// ─── Main AdminPage ───────────────────────────────────────────────────────────
const AdminPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { userId, email } = useSelector(s => s.auth);
  const { notifications, unreadCount } = useSelector(s => s.notifications);
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('Overview');
  const [users, setUsers] = useState([]);
  const [overdueCards, setOverdueCards] = useState([]);
  const [boards, setBoards] = useState([]);
  const [boardsLoading, setBoardsLoading] = useState(false);
  const [allNotifications, setAllNotifications] = useState([]);
  const [notifsLoading, setNotifsLoading] = useState(false);
  const [allCards, setAllCards] = useState([]);
  const [allCardsLoading, setAllCardsLoading] = useState(false);
  const [showOnlyOverdue, setShowOnlyOverdue] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');
  const [collapsed, setCollapsed] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  const [editUserTarget, setEditUserTarget] = useState(null);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [workspaces, setWorkspaces] = useState([]);
  const [workspacesLoading, setWorkspacesLoading] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState(null);
  const [editingBoard, setEditingBoard] = useState(null);

  const { showNotif, deletingNotif, clearingRead, handleBell, handleMarkRead, handleMarkAll, handleDeleteNotif, handleClearRead, notifRef } = useNotificationHandlers();

  useNotifications();

  useEffect(() => {
    loadUsers();
    loadOverdue();
    loadBoards();
    loadWorkspaces();
    loadAllCards();
  }, []);

  useEffect(() => {
    if (activeTab === 'Boards') loadBoards();
    if (activeTab === 'Notifications') loadAllNotifications();
    if (activeTab === 'Workspaces') loadWorkspaces();
    if (activeTab === 'Cards') loadAllCards();
  }, [activeTab]);

  const loadUsers = async () => { try { const res = await authApi.getAllUsers(); setUsers(res.data); } catch {} };
  const loadOverdue = async () => { try { const res = await cardApi.getOverdue(); setOverdueCards(res.data); } catch {} };
  
  const loadBoards = async () => {
    setBoardsLoading(true);
    try { const res = await boardApi.getAllBoards(); setBoards(res.data); } catch {}
    finally { setBoardsLoading(false); }
  };

  const loadWorkspaces = async () => {
    setWorkspacesLoading(true);
    try {
      const res = await workspaceApi.getAll();
      setWorkspaces(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      showMsg('Failed to load workspaces.', 'error');
    } finally {
      setWorkspacesLoading(false);
    }
  };

  const loadAllNotifications = async () => {
    setNotifsLoading(true);
    try { const res = await notificationApi.getAll(); setAllNotifications(Array.isArray(res.data) ? res.data : []); } catch {}
    finally { setNotifsLoading(false); }
  };

  const loadAllCards = async () => {
    setAllCardsLoading(true);
    try {
      const res = await cardApi.getAll();
      const cards = Array.isArray(res.data) ? res.data : [];

      // Fetch assignee names for all unique assignee IDs
      const assigneeIds = [...new Set(cards.map(c => c.assigneeId).filter(Boolean))];
      const profileMap = {};
      await Promise.all(
        assigneeIds.map(async (id) => {
          try {
            const profileRes = await authApi.getProfile(id);
            profileMap[id] = profileRes.data.fullName;
          } catch {
            profileMap[id] = null;
          }
        })
      );

      // Fetch board names for all unique board IDs
      const boardIds = [...new Set(cards.map(c => c.boardId).filter(Boolean))];
      const boardMap = {};
      await Promise.all(
        boardIds.map(async (id) => {
          try {
            const boardRes = await boardApi.getById(id);
            boardMap[id] = boardRes.data.name;
          } catch {
            boardMap[id] = null;
          }
        })
      );

      // Enrich cards with assignee names and board names
      const enrichedCards = cards.map(card => ({
        ...card,
        assigneeName: profileMap[card.assigneeId] || null,
        boardName: boardMap[card.boardId] || null,
      }));

      setAllCards(enrichedCards);
    } catch {}
    finally { setAllCardsLoading(false); }
  };

  const showMsg = (text, type = 'success') => {
    setMsg(text); setMsgType(type);
    setTimeout(() => setMsg(''), 4000);
  };

  const ensureBoardAdmin = async (boardId) => { try { await boardApi.addMember(boardId, { userId, role: 'ADMIN' }); } catch {} };

  const handleReactivate = async (uid) => {
    try { await authApi.reactivateUser(uid); showMsg('User reactivated!', 'success'); loadUsers(); }
    catch (err) { showMsg(err.response?.data?.message || 'Failed to reactivate.', 'error'); }
  };

  const handleDeleteUser = async (uid) => {
    if (!window.confirm('Permanently delete this user?')) return;
    try { await authApi.deleteUser(uid); showMsg('User deleted.', 'success'); loadUsers(); }
    catch (err) { showMsg(err.response?.data?.message || 'Failed to delete.', 'error'); }
  };

  const handleDeactivateUser = async (uid) => {
    if (!window.confirm('Deactivate this user? They will lose access until reactivated.')) return;
    try {
      await authApi.suspendUser(uid);
      showMsg('User deactivated.', 'success');
      loadUsers();
    } catch (err) {
      showMsg(err.response?.data?.message || 'Failed to deactivate.', 'error');
    }
  };

  const handleEditUser = async () => {
    showMsg('User updated successfully!', 'success');
    loadUsers();
  };

  const handleCreateUser = async () => {
    showMsg('User created successfully!', 'success');
    loadUsers();
  };

  const handleDeleteBoard = async (boardId) => {
    if (!window.confirm('Permanently delete this board?')) return;
    try { await ensureBoardAdmin(boardId); await boardApi.deleteBoard(boardId); showMsg('Board deleted.', 'success'); setBoards(prev => prev.filter(b => b.boardId !== boardId)); }
    catch (err) { showMsg(err.response?.data?.message || 'Failed to delete board.', 'error'); }
  };

  const handleCloseBoard = async (boardId) => {
    try { await ensureBoardAdmin(boardId); await boardApi.closeBoard(boardId); showMsg('Board closed.', 'success'); setBoards(prev => prev.map(b => b.boardId === boardId ? { ...b, closed: true } : b)); }
    catch (err) { showMsg(err.response?.data?.message || 'Failed to close board.', 'error'); }
  };

  const handleReopenBoard = async (boardId) => {
    try { await ensureBoardAdmin(boardId); await boardApi.reopenBoard(boardId); showMsg('Board reopened.', 'success'); setBoards(prev => prev.map(b => b.boardId === boardId ? { ...b, closed: false } : b)); }
    catch (err) { showMsg(err.response?.data?.message || 'Failed to reopen board.', 'error'); }
  };

  const handleEditBoard = async (updatedData) => {
    setBoards(prev =>
      prev.map(b => b.boardId === updatedData.boardId ? { ...b, ...updatedData } : b)
    );
    showMsg('Board updated successfully!', 'success');
  };

  const handleEditWorkspace = async (updatedData) => {
    setWorkspaces(prev =>
      prev.map(ws => ws.workspaceId === updatedData.workspaceId ? updatedData : ws)
    );
    showMsg('Workspace updated successfully!', 'success');
  };

  const handleDeleteWorkspace = async (workspaceId, workspaceName) => {
    if (!window.confirm(`Permanently delete workspace "${workspaceName}"? All boards and cards inside will also be deleted.`)) return;
    try {
      await workspaceApi.delete(workspaceId);
      setWorkspaces(prev => prev.filter(ws => ws.workspaceId !== workspaceId));
      showMsg('Workspace deleted successfully.', 'success');
    } catch (err) {
      showMsg(err.response?.data?.message || 'Failed to delete workspace.', 'error');
    }
  };

  const generateActivityReport = () => {
    const now = formatDateTimeFull(new Date().toISOString());

    const userRows = [
      ['USERS REPORT', '', '', '', ''],
      [`Generated: ${now}`, '', '', '', ''],
      [''],
      ['User ID', 'Full Name', 'Email', 'Role', 'Status', 'Joined'],
      ...users.map(u => [
        u.userId,
        u.fullName,
        u.email,
        u.role === 'PLATFORM_ADMIN' ? 'Admin' : u.role === 'BOARD_OWNER' ? 'Board Owner' : 'Member',
        u.active ? 'Active' : 'Suspended',
        u.createdAt ? formatDateShort(u.createdAt) : '',
      ]),
      [''],
      [`Total: ${users.length}`, `Active: ${users.filter(u => u.active).length}`, `Suspended: ${users.filter(u => !u.active).length}`, '', '', ''],
    ];

    const workspaceRows = [
      [''],
      ['WORKSPACES REPORT', '', '', ''],
      ['Workspace ID', 'Name', 'Description', 'Visibility', 'Members'],
      ...workspaces.map(ws => [
        ws.workspaceId,
        ws.name,
        ws.description || 'null',
        ws.visibility,
        ws.memberCount ?? 'null',
      ]),
      [''],
      [`Total: ${workspaces.length}`, `Public: ${workspaces.filter(w => w.visibility === 'PUBLIC').length}`, `Private: ${workspaces.filter(w => w.visibility === 'PRIVATE').length}`, '', ''],
    ];

    const boardRows = [
      [''],
      ['BOARDS REPORT', '', '', '', ''],
      ['Board ID', 'Name', 'Workspace', 'Visibility', 'Status'],
      ...boards.map(b => [
        b.boardId,
        b.name,
        b.workspaceName || 'null',
        b.visibility,
        b.closed ? 'Closed' : 'Open',
      ]),
      [''],
      [`Total: ${boards.length}`, `Open: ${boards.filter(b => !b.closed).length}`, `Closed: ${boards.filter(b => b.closed).length}`, '', ''],
    ];

    const isOverdue = (card) => {
      if (!card.dueDate) return false;
      return new Date(card.dueDate.split('T')[0]) < new Date(new Date().toDateString());
    };

    const cardRows = [
      [''],
      ['CARDS REPORT', '', '', '', '', '', ''],
      ['Card ID', 'Title', 'Board', 'Status', 'Priority', 'Assignee', 'Due Date', 'Overdue'],
      ...allCards.map(c => [
        c.cardId,
        c.title,
        c.boardName || 'null',
        c.status?.replace(/_/g, ' ') || 'null',
        c.priority || 'null',
        c.assigneeName || 'null',
        c.dueDate ? c.dueDate.split('T')[0] : 'null',
        isOverdue(c) ? 'YES' : 'NO',
      ]),
      [''],
      [
        `Total: ${allCards.length}`,
        `To Do: ${allCards.filter(c => c.status === 'TO_DO').length}`,
        `In Progress: ${allCards.filter(c => c.status === 'IN_PROGRESS').length}`,
        `Done: ${allCards.filter(c => c.status === 'DONE').length}`,
        `Overdue: ${allCards.filter(isOverdue).length}`,
        '', '', '',
      ],
    ];

    const allRows = [...userRows, ...workspaceRows, ...boardRows, ...cardRows];
    const csvContent = allRows
      .map(row =>
        row.map(cell => {
          const str = String(cell ?? '');
          // wrap in quotes if contains comma, quote or newline
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str.replace(/"/g, '""')}"`
            : str;
        }).join(',')
      )
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const date = new Date().toISOString().split('T')[0];
    link.href     = url;
    link.download = `flowboard-activity-report-${date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showMsg('Activity report downloaded successfully!', 'success');
  };

  const handleSendNotif = async (form) => {
    setSendLoading(true);
    try {
      if (form.audienceMode === 'single') {
        const payload = {
          recipientId: parseInt(form.selectedUserId),
          actorId: parseInt(userId),
          type: form.type || 'MENTION',
          title: form.title,
          message: form.message,
          relatedId: 0,
          relatedType: 'SYSTEM',
          deepLinkUrl: '/dashboard',
        };
        console.log('Sending single notif payload:', payload); // ← check this in browser console
        await notificationApi.sendSingle(payload);
      } else {
        const usersRes = await authApi.getAllUsers();
        const allUserIds = usersRes.data.map(u => u.userId).filter(id => id !== parseInt(userId));
        if (allUserIds.length === 0) { showMsg('No users to notify.', 'error'); return; }
        await notificationApi.sendBulk({
          recipientIds: allUserIds,
          actorId: parseInt(userId),
          type: form.type || 'MENTION',
          title: form.title,
          message: form.message,
          relatedId: 0,
          relatedType: 'SYSTEM',
          deepLinkUrl: '/dashboard',
        });
      }
      showMsg('Notification sent successfully!', 'success');
      setShowSendModal(false);
    } catch (err) {
      showMsg(err.response?.data?.message || 'Failed to send.', 'error');
    } finally {
      setSendLoading(false);
    }
  };

  const handleLogout = () => { dispatch(logout()); localStorage.clear(); navigate('/'); };

  const tabs = ['Overview', 'Users', 'Workspaces', 'Boards', 'Cards', 'Notifications'];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f7f8fd', fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} unreadCount={unreadCount} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar email={email} unreadCount={unreadCount} notifications={notifications}
          onBellClick={handleBell} showNotif={showNotif}
          onMarkRead={handleMarkRead} onMarkAll={handleMarkAll}
          onDeleteNotif={handleDeleteNotif} onLogout={handleLogout}
          deletingNotif={deletingNotif} clearingRead={clearingRead} onClearRead={handleClearRead} notifRef={notifRef} />

        <main style={{ flex: 1, padding: '32px 32px', overflowY: 'auto' }}>

          {/* Toast */}
          {msg && (
            <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, fontSize: 13, fontWeight: 500, background: msgType === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${msgType === 'success' ? '#bbf7d0' : '#fecaca'}`, color: msgType === 'success' ? '#16a34a' : '#dc2626' }}>
              {msgType === 'success' ? '✅' : '⚠️'} {msg}
            </div>
          )}

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 0, borderBottom: '2px solid #f0f0f7' }}>
              {tabs.map(tab => (
                <button key={tab} onClick={() => { setActiveTab(tab); setMsg(''); }}
                  style={{
                    padding: '10px 20px', background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: 14, fontWeight: activeTab === tab ? 700 : 500,
                    color: activeTab === tab ? '#6366f1' : '#6b7280',
                    borderBottom: activeTab === tab ? '2px solid #6366f1' : '2px solid transparent',
                    marginBottom: -2, transition: 'all 0.15s', whiteSpace: 'nowrap',
                  }}>
                  {tab}
                </button>
              ))}
            </div>
            
            {activeTab === 'Notifications' && (
              <button onClick={() => setShowSendModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 8px rgba(99,102,241,0.25)', whiteSpace: 'nowrap' }}>
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                Send Notification
              </button>
            )}
          </div>

          {/* Tab content */}
          {activeTab === 'Overview' && (
            <OverviewTab
              users={users}
              overdueCards={overdueCards}
              setActiveTab={setActiveTab}
              boards={boards}
              workspaces={workspaces}
              allCards={allCards}
              allCardsLoading={allCardsLoading}
              boardsLoading={boardsLoading}
              workspacesLoading={workspacesLoading}
              onExportReport={generateActivityReport}
            />
          )}
          {activeTab === 'Users' && <UsersTab users={users} onReactivate={handleReactivate} onDelete={handleDeleteUser} onDeactivate={handleDeactivateUser} onEdit={setEditUserTarget} onAddUser={() => setShowCreateUser(true)} />}
          {activeTab === 'Boards' && (
            <BoardsTab
              boards={boards}
              boardsLoading={boardsLoading}
              onClose={handleCloseBoard}
              onReopen={handleReopenBoard}
              onDelete={handleDeleteBoard}
              onEdit={(board) => setEditingBoard(board)}
            />
          )}
          {activeTab === 'Cards' && (
            <CardsTab
              allCards={allCards}
              allCardsLoading={allCardsLoading}
              showOnlyOverdue={showOnlyOverdue}
              setShowOnlyOverdue={setShowOnlyOverdue}
            />
          )}
          {activeTab === 'Notifications' && <AllNotifsTab allNotifications={allNotifications} notifsLoading={notifsLoading} onRefresh={loadAllNotifications} users={users} />}
          {activeTab === 'Workspaces' && (
            <WorkspacesTab
              workspaces={workspaces}
              workspacesLoading={workspacesLoading}
              onEdit={(ws) => setEditingWorkspace(ws)}
              onDelete={handleDeleteWorkspace}
            />
          )}
        </main>
      </div>

      {showSendModal && <SendNotifModal onClose={() => setShowSendModal(false)} onSend={handleSendNotif} loading={sendLoading} users={users} />}
      {editUserTarget && (
        <EditUserModal
          user={editUserTarget}
          onClose={() => setEditUserTarget(null)}
          onSave={handleEditUser}
        />
      )}
      {showCreateUser && (
        <CreateUserModal
          onClose={() => setShowCreateUser(false)}
          onCreate={handleCreateUser}
        />
      )}
      {editingWorkspace && (
        <EditWorkspaceModal
          workspace={editingWorkspace}
          onClose={() => setEditingWorkspace(null)}
          onUpdate={(updated) => {
            handleEditWorkspace(updated);
            setEditingWorkspace(null);
          }}
        />
      )}
      {editingBoard && (
        <EditBoardModal
          board={editingBoard}
          onClose={() => setEditingBoard(null)}
          onUpdate={(updated) => {
            handleEditBoard(updated);
            setEditingBoard(null);
          }}
        />
      )}
    </div>
  );
};

export default AdminPage;