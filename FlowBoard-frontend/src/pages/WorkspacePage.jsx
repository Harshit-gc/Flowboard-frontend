import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import TopBar from '../components/layout/TopBar';
import Sidebar from '../components/layout/Sidebar';
import { workspaceApi } from '../api/workspaceApi';
import { boardApi } from '../api/boardApi';
import { authApi } from '../api/authApi';
import { setCurrentWorkspace, removeWorkspace } from '../store/workspaceSlice';
import { useNotifications, useNotificationHandlers } from '../hooks/useNotifications';
import { useAuth } from '../hooks/useAuth';
import { notificationApi } from '../api/notificationApi';
import { setNotifications } from '../store/notificationSlice';
import { timeAgo, formatDate } from '../utils/dateUtils';

// ─── Colors ──────────────────────────────────────────────────────────────────
const BOARD_COLORS = ['#6366f1','#f59e0b','#10b981','#ef4444','#8b5cf6','#0ea5e9'];
const WS_COLORS = ['#6366f1','#f59e0b','#10b981','#ef4444','#8b5cf6','#0ea5e9','#f97316','#14b8a6'];
const wsColor = (id) => WS_COLORS[(id || 0) % WS_COLORS.length];

// ─── Modals (unchanged logic, restyled) ──────────────────────────────────────
const EditWorkspaceModal = ({ workspace, onClose, onUpdate }) => {
  const [form, setForm] = useState({ name: workspace.name || '', description: workspace.description || '', visibility: workspace.visibility || 'PRIVATE' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Workspace name is required.'); return; }
    setLoading(true); setError('');
    try { const res = await workspaceApi.update(workspace.workspaceId, form); onUpdate(res.data); onClose(); }
    catch (err) { setError(err.response?.data?.message || 'Failed to update workspace.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Edit Workspace</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">⚠️ {error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(''); }}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" rows={3} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Visibility</label>
            <select value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300">
              <option value="PRIVATE">🔒 Private</option>
              <option value="PUBLIC">🌐 Public</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">{loading ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const DeleteWorkspaceModal = ({ workspace, onClose, onDelete }) => {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isConfirmed = confirmText === workspace.name;

  const handleDelete = async () => {
    if (!isConfirmed) return;
    setLoading(true); setError('');
    try { await onDelete(); }
    catch (err) { setError(err.response?.data?.message || 'Failed to delete.'); setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-red-600">Delete Workspace</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <p className="font-medium mb-1">⚠️ This action is permanent and cannot be undone.</p>
          <p>All boards, lists, and cards will be deleted.</p>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">Type <span className="font-bold">{workspace.name}</span> to confirm</label>
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-300" placeholder={workspace.name} />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
          <button type="button" onClick={handleDelete} disabled={!isConfirmed || loading}
            className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed">
            {loading ? 'Deleting...' : 'Delete Workspace'}
          </button>
        </div>
      </div>
    </div>
  );
};

const CreateBoardModal = ({ workspaceId, onClose, onCreate }) => {
  const [form, setForm] = useState({ name: '', description: '', visibility: 'PRIVATE', workspaceId });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const res = await boardApi.create(form); onCreate(res.data); onClose(); }
    catch (err) { alert(err.response?.data?.message || 'Failed to create board'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Create Board</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Board Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              placeholder="e.g. Website Redesign" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              placeholder="Optional description" rows={2} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Visibility</label>
            <select value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300">
              <option value="PRIVATE">Private</option>
              <option value="PUBLIC">Public</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Board'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const InviteModal = ({ workspaceId, onClose, onInvited }) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [role, setRole] = useState('MEMBER');
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true); setError(''); setSearchResults([]); setSelectedUser(null);
    try {
      const res = await authApi.searchUsers(query.trim());
      const results = Array.isArray(res.data) ? res.data : [res.data];
      if (results.length === 0) setError('No users found.');
      else setSearchResults(results);
    } catch { setError('No users found.'); }
    finally { setSearching(false); }
  };

  const handleInvite = async () => {
    if (!selectedUser) return;
    setLoading(true); setError(''); setSuccess('');
    try {
      await workspaceApi.addMember(workspaceId, { userId: selectedUser.userId, role });
      setSuccess(`${selectedUser.fullName || selectedUser.email} added as ${role}.`);
      setSelectedUser(null); setSearchResults([]); setQuery('');
      onInvited();
    } catch (err) { setError(err.response?.data?.message || 'Failed to add member.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Invite Member</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">⚠️ {error}</div>}
        {success && <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-600 text-sm">✅ {success}</div>}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Search by name</label>
          <div className="flex gap-2">
            <input value={query} onChange={(e) => { setQuery(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Enter user name..."
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
            <button type="button" onClick={handleSearch} disabled={searching || !query.trim()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {searching ? '...' : 'Search'}
            </button>
          </div>
        </div>
        {searchResults.length > 0 && (
          <div className="mb-4 border border-gray-100 rounded-xl overflow-hidden">
            {searchResults.map(user => (
              <div key={user.userId} onClick={() => { setSelectedUser(user); setSearchResults([]); setQuery(''); }}
                className="flex items-center gap-3 p-3 cursor-pointer hover:bg-indigo-50 transition">
                <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xs">
                  {user.fullName?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div><p className="text-sm font-medium text-gray-800">{user.fullName}</p><p className="text-xs text-gray-400">{user.email}</p></div>
              </div>
            ))}
          </div>
        )}
        {selectedUser && (
          <div className="mb-4 p-3 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-200 rounded-full flex items-center justify-center text-indigo-700 font-bold text-xs">
              {selectedUser.fullName?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div className="flex-1"><p className="text-sm font-medium text-gray-800">{selectedUser.fullName}</p><p className="text-xs text-gray-500">{selectedUser.email}</p></div>
            <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
          </div>
        )}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300">
            <option value="MEMBER">Member — Can view and contribute</option>
            <option value="ADMIN">Admin — Can manage workspace settings</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
          <button type="button" onClick={handleInvite} disabled={!selectedUser || loading}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed">
            {loading ? 'Adding...' : 'Add Member'}
          </button>
        </div>
      </div>
    </div>
  );
};

const RemoveMemberModal = ({ target, onClose, onConfirm }) => {
  const [loading, setLoading] = useState(false);
  const handleConfirm = async () => { setLoading(true); await onConfirm(); setLoading(false); };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Remove Member</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="mb-6 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
          Are you sure you want to remove <span className="font-medium">{target.fullName}</span>? They will lose access to all boards.
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
          <button type="button" onClick={handleConfirm} disabled={loading}
            className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-40">
            {loading ? 'Removing...' : 'Remove Member'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Board Card ───────────────────────────────────────────────────────────────
const BoardCard = ({ board, index, onClick }) => {
  const color = BOARD_COLORS[index % BOARD_COLORS.length];
  const icons = ['📊','🎯','📱','🚀','💡','🔧'];
  const icon = icons[index % icons.length];

  return (
    <div onClick={onClick}
      style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, overflow: 'hidden', cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 20px rgba(99,102,241,0.1)'; e.currentTarget.style.borderColor = '#e0e0f7'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#f0f0f7'; }}>
      {/* Icon header */}
      <div style={{ padding: '20px 20px 12px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
          {icon}
        </div>
      </div>
      <div style={{ padding: '0 20px 20px' }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: '#1e1b4b', marginBottom: 4 }}>{board.name}</div>
        {board.description && (
          <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 6, lineHeight: 1.5,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {board.description}
          </div>
        )}
        {board.updatedAt && (
          <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Updated {timeAgo(board.updatedAt)}</div>
        )}
        <div style={{ fontSize: 12, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M17 20h5v-2a4 4 0 00-5-3.5M9 20H4v-2a4 4 0 015-3.5m0 0a4 4 0 118 0"/></svg>
          {board.memberCount || 0} members
        </div>
      </div>
    </div>
  );
};

// ─── Main WorkspacePage ───────────────────────────────────────────────────────
const WorkspacePage = () => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { userId, role, email } = useSelector(s => s.auth);
  const { notifications, unreadCount } = useSelector(s => s.notifications);
  const { isAdmin: isGlobalAdmin } = useAuth();

  const [workspace, setWorkspace] = useState(null);
  const [boards, setBoards] = useState([]);
  const [closedBoards, setClosedBoards] = useState([]);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [ownerName, setOwnerName] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [activeTab, setActiveTab] = useState('Boards');
  const [collapsed, setCollapsed] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const { showNotif, deletingNotif, clearingRead, handleBell, handleMarkRead, handleMarkAll, handleDeleteNotif, handleClearRead, notifRef } = useNotificationHandlers();

  useNotifications();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [wsRes, boardRes] = await Promise.all([
          workspaceApi.getById(workspaceId),
          boardApi.getByWorkspace(workspaceId),
        ]);
        setWorkspace(wsRes.data);
        setBoards(boardRes.data);
        dispatch(setCurrentWorkspace(wsRes.data));
        if (wsRes.data?.ownerId) {
          try {
            const ownerRes = await authApi.getProfile(wsRes.data.ownerId);
            setOwnerName(ownerRes.data?.fullName || ownerRes.data?.username || 'Unknown');
          } catch { setOwnerName('Unknown'); }
        }
      } catch (err) {
        console.error('Failed to load workspace:', err);
      }
      finally { setLoading(false); }
    };
    fetchData();
  }, [workspaceId, dispatch]);

  useEffect(() => {
    if (activeTab === 'Members') fetchMembers();
    if (activeTab === 'Closed') fetchClosedBoards();
  }, [activeTab, workspaceId]);

  const fetchMembers = async () => {
    setMembersLoading(true);
    try {
      const res = await workspaceApi.getMembers(workspaceId);
      const enriched = await Promise.all(res.data.map(async (m) => {
        try {
          const profileRes = await authApi.getProfile(m.userId);
          return { ...m, fullName: profileRes.data?.fullName || 'Unknown', email: profileRes.data?.email || '—', avatarInitial: profileRes.data?.fullName?.charAt(0)?.toUpperCase() || '?' };
        } catch { return { ...m, fullName: 'Unknown', email: '—', avatarInitial: '?' }; }
      }));
      setMembers(enriched);
    } catch { setMembers([]); }
    finally { setMembersLoading(false); }
  };

  const fetchClosedBoards = async () => {
    try {
      const res = await boardApi.getClosedByWorkspace(workspaceId);
      setClosedBoards(Array.isArray(res.data) ? res.data : []);
    } catch { setClosedBoards([]); }
  };

  const handleWorkspaceUpdate = (updated) => { setWorkspace(updated); dispatch(setCurrentWorkspace(updated)); };

  const handleDeleteWorkspace = async () => {
    await workspaceApi.delete(workspaceId);
    dispatch(removeWorkspace(parseInt(workspaceId)));
    navigate('/dashboard');
  };

  const handleRemoveMember = async () => {
    if (!removeTarget) return;
    try { await workspaceApi.removeMember(workspaceId, removeTarget.userId); setRemoveTarget(null); fetchMembers(); }
    catch (err) { alert(err.response?.data?.message || 'Failed to remove member.'); setRemoveTarget(null); }
  };

  const handleRoleChange = async (memberId, newRole) => {
    try {
      await workspaceApi.updateMemberRole(workspaceId, memberId, { role: newRole });
      setMembers(prev => prev.map(m => m.userId === memberId ? { ...m, role: newRole } : m));
    } catch (err) { alert(err.response?.data?.message || 'Failed to update role.'); }
  };

  const handleLogout = () => { dispatch({ type: 'auth/logout' }); localStorage.clear(); navigate('/'); };

  const isOwner = workspace?.ownerId === userId;
  const canManage = isOwner || isGlobalAdmin;
  const isBoardOwnerOrAdmin = (board) =>
    board.createdById === userId ||
    isGlobalAdmin;
  const color = wsColor(workspace?.workspaceId);

  if (loading) return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f7f8fd', fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} unreadCount={unreadCount} />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 36, height: 36, border: '4px solid #e0e0f7', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    </div>
  );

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

          {/* ── Workspace Header ── */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {/* Workspace icon */}
              <div style={{ width: 52, height: 52, borderRadius: 14, background: color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span style={{ fontSize: 24, fontWeight: 800, color: color }}>
                  {workspace?.name?.charAt(0)?.toUpperCase()}
                </span>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 3 }}>
                  <h1 style={{ fontSize: 20, fontWeight: 800, color: '#1e1b4b', margin: 0 }}>{workspace?.name}</h1>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#6b7280', background: '#f3f4f6', borderRadius: 6, padding: '3px 10px' }}>
                    <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      {workspace?.visibility === 'PUBLIC'
                        ? <><circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 010 20"/></>
                        : <><rect x="3" y="11" width="18" height="11" rx="2"/><path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4"/></>}
                    </svg>
                    {workspace?.visibility === 'PUBLIC' ? 'Public' : 'Private'}
                  </span>
                </div>
                {workspace?.description && (
                  <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 2 }}>{workspace.description}</div>
                )}
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  Created by <span style={{ fontWeight: 600, color: '#6b7280' }}>{isOwner ? 'you' : ownerName}</span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              {/* Member avatars placeholder */}
              <div style={{ display: 'flex', marginRight: 4 }}>
                {members.slice(0, 3).map((m, i) => (
                  <div key={m.memberId || i} style={{ width: 28, height: 28, borderRadius: '50%', background: wsColor(i), border: '2px solid #fff', marginLeft: i === 0 ? 0 : -8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 11, fontWeight: 700 }}>
                    {m.avatarInitial || '?'}
                  </div>
                ))}
              </div>
              <button onClick={() => setShowInviteModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 8px rgba(99,102,241,0.25)' }}>
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5"><path strokeLinecap="round" d="M12 5v14M5 12h14"/></svg>
                Invite
              </button>
              {/* 3-dot more menu */}
              {canManage && (
                <div style={{ position: 'relative' }}>
                  <button onClick={() => setShowMoreMenu(!showMoreMenu)}
                    style={{ width: 34, height: 34, borderRadius: 8, border: '1.5px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: 18 }}>⋯</button>
                  {showMoreMenu && (
                    <div style={{ position: 'absolute', right: 0, top: 40, background: '#fff', border: '1px solid #f0f0f7', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.1)', zIndex: 20, minWidth: 140, overflow: 'hidden' }}>
                      {isOwner && (
                        <button onClick={() => { setShowEditModal(true); setShowMoreMenu(false); }}
                          style={{ width: '100%', textAlign: 'left', padding: '10px 16px', background: 'none', border: 'none', fontSize: 13, color: '#374151', cursor: 'pointer' }}>✏️ Edit Workspace</button>
                      )}
                      <button onClick={() => { setShowDeleteModal(true); setShowMoreMenu(false); }}
                        style={{ width: '100%', textAlign: 'left', padding: '10px 16px', background: 'none', border: 'none', fontSize: 13, color: '#ef4444', cursor: 'pointer' }}>🗑️ Delete Workspace</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Tabs ── */}
          <div style={{ display: 'flex', gap: 0, borderBottom: '2px solid #f0f0f7', marginBottom: 28 }}>
            {['Boards', 'Members', 'Closed'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                style={{
                  padding: '10px 20px', background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 14, fontWeight: activeTab === tab ? 700 : 500,
                  color: activeTab === tab ? '#6366f1' : '#6b7280',
                  borderBottom: activeTab === tab ? '2px solid #6366f1' : '2px solid transparent',
                  marginBottom: -2, transition: 'all 0.15s',
                }}>
                {tab}
              </button>
            ))}
          </div>

          {/* ── Boards Tab ── */}
          {activeTab === 'Boards' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
              {boards.map((board, i) => (
                <BoardCard key={board.boardId} board={board} index={i} onClick={() => navigate(`/board/${board.boardId}`)} />
              ))}
              {/* Create Board card */}
              <div onClick={() => setShowModal(true)}
                style={{ border: '2px dashed #e0e0f0', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer', color: '#9ca3af', minHeight: 140, transition: 'border-color 0.15s, color 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.color = '#6366f1'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e0e0f0'; e.currentTarget.style.color = '#9ca3af'; }}>
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M12 5v14M5 12h14"/></svg>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Create Board</span>
              </div>
            </div>
          )}

          {/* ── Members Tab ── */}
          {/* ── Members Tab ── */}
          {activeTab === 'Members' && (
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #f0f0f7', overflow: 'hidden' }}>
              {/* Table Header Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: '#1e1b4b' }}>Board Members</div>
                  <div style={{ fontSize: 13, color: '#9ca3af', marginTop: 2 }}>{workspace?.name}</div>
                </div>
                <button onClick={() => setShowInviteModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 8px rgba(99,102,241,0.25)' }}>
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5"><path strokeLinecap="round" d="M12 5v14M5 12h14"/></svg>
                  Add Member
                </button>
              </div>

              {membersLoading ? (
                <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[1,2,3].map(i => <div key={i} style={{ height: 52, background: '#f0f0f7', borderRadius: 8, animation: 'pulse 1.5s infinite' }} />)}
                </div>
              ) : members.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
                  <div style={{ fontWeight: 600, fontSize: 15, color: '#6b7280' }}>No members found</div>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderTop: '1px solid #f0f0f7', borderBottom: '1px solid #f0f0f7', background: '#fafafa' }}>
                      {['Member', 'Email', 'Role', 'Joined On', 'Actions'].map(col => (
                        <th key={col} style={{ padding: '10px 24px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#9ca3af', letterSpacing: '0.03em' }}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member, i) => {
                      const isMe = member.userId === userId;
                      const isOwnerMember = member.userId === workspace?.ownerId;
                      const roleColor = member.role === 'ADMIN'
                        ? { bg: '#eef2ff', color: '#6366f1' }
                        : { bg: '#f0fdf4', color: '#16a34a' };
                      return (
                        <tr key={member.memberId}
                          style={{ borderBottom: i < members.length - 1 ? '1px solid #f7f7f7' : 'none' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          {/* Member */}
                          <td style={{ padding: '14px 24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                                {member.avatarInitial}
                              </div>
                              <div style={{ fontWeight: 600, fontSize: 14, color: '#1e1b4b' }}>
                                {member.fullName}
                                {isOwnerMember && <span style={{ marginLeft: 6, fontSize: 11, color: '#f59e0b' }}>👑</span>}
                                {isMe && <span style={{ marginLeft: 6, fontSize: 11, color: '#6366f1', fontWeight: 400 }}>(You)</span>}
                              </div>
                            </div>
                          </td>
                          {/* Email */}
                          <td style={{ padding: '14px 24px', fontSize: 13, color: '#6b7280' }}>{member.email}</td>
                          {/* Role */}
                          <td style={{ padding: '14px 24px' }}>
                            <span style={{ fontSize: 12, padding: '4px 12px', borderRadius: 20, background: roleColor.bg, color: roleColor.color, fontWeight: 600 }}>
                              {member.role}
                            </span>
                          </td>
                          {/* Joined On */}
                          <td style={{ padding: '14px 24px', fontSize: 13, color: '#6b7280' }}>
                            {member.joinedAt ? formatDate(member.joinedAt) : '—'}
                          </td>
                          {/* Actions */}
                          <td style={{ padding: '14px 24px' }}>
                            {(isOwner && !isMe) ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <select value={member.role} onChange={(e) => handleRoleChange(member.userId, e.target.value)}
                                  style={{ fontSize: 12, padding: '5px 10px', borderRadius: 7, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', outline: 'none', color: '#374151' }}>
                                  <option value="MEMBER">MEMBER</option>
                                  <option value="ADMIN">ADMIN</option>
                                </select>
                                <button onClick={() => setRemoveTarget({ ...member, isSelf: false })}
                                  style={{ fontSize: 12, color: '#ef4444', background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 7, padding: '5px 12px', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                  Remove
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: 12, color: '#c4c4d4' }}>—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ── Closed Boards Tab ── */}
          {activeTab === 'Closed' && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280', marginBottom: 16 }}>
                Closed Boards <span style={{ fontWeight: 400, color: '#9ca3af' }}>({closedBoards.length})</span>
              </div>
              {closedBoards.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>📦</div>
                  <div style={{ fontWeight: 600, fontSize: 15, color: '#6b7280' }}>No closed boards</div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                  {closedBoards.map((board, i) => (
                    <div key={board.boardId}
                      style={{ background: '#fff', border: '1px solid #f0f0f7', borderRadius: 14, overflow: 'hidden', opacity: 0.7 }}>
                      <div style={{ height: 72, background: BOARD_COLORS[i % BOARD_COLORS.length], opacity: 0.4 }} />
                      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14, color: '#6b7280' }}>{board.name}</div>
                          <div style={{ fontSize: 12, color: '#9ca3af' }}>🔒 Closed</div>
                        </div>
                        {isBoardOwnerOrAdmin(board) && (
                          <button onClick={async () => {
                            try {
                              await boardApi.reopenBoard(board.boardId);
                              setClosedBoards(prev => prev.filter(b => b.boardId !== board.boardId));
                              const res = await boardApi.getByWorkspace(workspaceId);
                              setBoards(res.data);
                            } catch (err) { alert(err.response?.data?.message || 'Failed to reopen board.'); }
                          }}
                            style={{ fontSize: 12, color: '#6366f1', border: '1px solid #c7d2fe', borderRadius: 6, padding: '5px 12px', background: '#fff', cursor: 'pointer' }}>
                            Reopen
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ── Modals ── */}
      {showModal && <CreateBoardModal workspaceId={parseInt(workspaceId)} onClose={() => setShowModal(false)} onCreate={board => setBoards([...boards, board])} />}
      {showEditModal && <EditWorkspaceModal workspace={workspace} onClose={() => setShowEditModal(false)} onUpdate={handleWorkspaceUpdate} />}
      {showInviteModal && <InviteModal workspaceId={parseInt(workspaceId)} onClose={() => setShowInviteModal(false)} onInvited={() => { if (activeTab === 'Members') fetchMembers(); }} />}
      {removeTarget && <RemoveMemberModal target={removeTarget} onClose={() => setRemoveTarget(null)} onConfirm={handleRemoveMember} />}
      {showDeleteModal && <DeleteWorkspaceModal workspace={workspace} onClose={() => setShowDeleteModal(false)} onDelete={handleDeleteWorkspace} />}
    </div>
  );
};

export default WorkspacePage;