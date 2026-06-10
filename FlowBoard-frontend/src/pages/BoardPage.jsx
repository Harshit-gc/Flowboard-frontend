import { useEffect, useState, useCallback, useRef  } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import Navbar from '../components/layout/Navbar';
import { boardApi } from '../api/boardApi';
import { listApi } from '../api/listApi';
import { cardApi } from '../api/cardApi';
import { labelApi } from '../api/labelApi';
import {
  setCurrentBoard, setLists, setLabels, addList, updateList, removeList, addCard, setCardsForList,
  addLabel, updateLabel, removeLabel,
} from '../store/boardSlice';
import { useNotifications } from '../hooks/useNotifications';
import { PRIORITY_COLORS, STATUS_COLORS } from '../utils/constants';
import { formatDate } from '../utils/dateUtils';
import CardDetailModal from '../components/CardDetailModal';
import BoardAnalyticsModal from '../components/BoardAnalyticsModal';

// ─── Edit Board Modal ───
const EditBoardModal = ({ board, onClose, onUpdate }) => {
  const [form, setForm] = useState({
    name: board.name || '',
    description: board.description || '',
    background: board.background || '',
    visibility: board.visibility || 'PRIVATE',
    workspaceId: board.workspaceId,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [urlError, setUrlError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const isImageUrl = form.background.startsWith('http') || form.background.startsWith('/');
  const isHexColor = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(form.background);

  const handleBackgroundChange = (val) => {
    setForm({ ...form, background: val });
    setUrlError('');
    setPreviewFailed(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Board name is required.'); return; }
    if (isImageUrl && previewFailed) {
      setUrlError('Image URL is invalid or could not be loaded. Please use a different URL.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await boardApi.update(board.boardId, form);
      onUpdate(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update board.');
    } finally {
      setLoading(false);
    }
  };

  // Quick preset colors
  const presetColors = [
    '#1d2b3a', '#6366f1', '#0ea5e9', '#10b981',
    '#f59e0b', '#ef4444', '#8b5cf6', '#f97316',
    '#14b8a6', '#ec4899', '#64748b', '#1e293b',
  ];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Edit Board Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2">
            <span>⚠️</span><span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Board Name</label>
            <input
              value={form.name}
              onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(''); }}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              placeholder="Enter board name"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              placeholder="Optional description"
              rows={2}
            />
          </div>

          {/* Background */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Background</label>

            {/* Color wheel + hex input row */}
            <div className="flex items-center gap-3 mb-3">
              {/* Native color picker wheel */}
              <div style={{ position: 'relative', width: 38, height: 38, flexShrink: 0 }}>
                <input
                  type="color"
                  value={isHexColor ? form.background : '#1d2b3a'}
                  onChange={(e) => handleBackgroundChange(e.target.value)}
                  style={{
                    position: 'absolute', inset: 0, width: '100%', height: '100%',
                    opacity: 0, cursor: 'pointer', zIndex: 2,
                  }}
                  title="Pick a color"
                />
                {/* Visual circle showing current color */}
                <div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  background: isHexColor ? form.background : 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)',
                  border: '2px solid #e5e7eb', cursor: 'pointer',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                }} />
              </div>

              {/* Text input for hex or URL */}
              <input
                value={form.background}
                onChange={(e) => handleBackgroundChange(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                placeholder="e.g. #4F46E5 or image URL"
              />
            </div>

            {/* Preset color swatches */}
            <div className="flex flex-wrap gap-2 mb-3">
              {presetColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleBackgroundChange(color)}
                  style={{
                    width: 26, height: 26, borderRadius: '50%',
                    background: color, border: form.background === color ? '3px solid #6366f1' : '2px solid #e5e7eb',
                    cursor: 'pointer', flexShrink: 0,
                    boxShadow: form.background === color ? '0 0 0 2px #fff, 0 0 0 4px #6366f1' : 'none',
                    transition: 'box-shadow 0.15s',
                  }}
                  title={color}
                />
              ))}
            </div>

            {/* URL error */}
            {urlError && (
              <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2">
                <span>⚠️</span><span>{urlError}</span>
              </div>
            )}

            {/* Live preview */}
            {form.background && (
              <div style={{ marginTop: 8 }}>
                <p className="text-xs text-gray-400 mb-1">Preview</p>
                <div style={{
                  height: 56, borderRadius: 10, border: '1px solid #e5e7eb', overflow: 'hidden',
                  background: isImageUrl ? undefined : (form.background || '#1d2b3a'),
                  backgroundImage: isImageUrl ? `url(${form.background})` : undefined,
                  backgroundSize: 'cover', backgroundPosition: 'center',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {isImageUrl && (
                    <img
                      src={form.background}
                      alt=""
                      onError={() => {
                        setPreviewFailed(true);
                        setUrlError('Image URL is invalid or could not be loaded. Please use a different URL.');
                      }}
                      onLoad={() => { setPreviewFailed(false); setUrlError(''); }}
                      style={{ display: 'none' }}
                    />
                  )}
                  {previewFailed && (
                    <span style={{ fontSize: 12, color: '#ef4444', background: 'rgba(255,255,255,0.9)', padding: '4px 10px', borderRadius: 6 }}>
                      ⚠️ Image failed to load
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Visibility</label>
            <select
              value={form.visibility}
              onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            >
              <option value="PRIVATE">🔒 Private — Only members can view</option>
              <option value="PUBLIC">🌐 Public — Anyone can view</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={loading || (isImageUrl && previewFailed)}
              className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Delete Board Modal ───
const DeleteBoardModal = ({ board, onClose, onDelete }) => {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isConfirmed = confirmText === board.name;

  const handleDelete = async () => {
    if (!isConfirmed) return;
    setLoading(true);
    setError('');
    try {
      await onDelete();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete board.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-red-600">Delete Board</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <p className="font-medium mb-1">⚠️ This action is permanent and cannot be undone.</p>
          <p>Deleting this board will also permanently delete all its lists and cards.</p>
        </div>
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Type <span className="font-bold text-gray-900">{board.name}</span> to confirm
          </label>
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-300"
            placeholder={board.name}
          />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={!isConfirmed || loading}
            className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {loading ? 'Deleting...' : 'Delete Board'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Board Members Modal ───
const BoardMembersModal = ({ boardId, currentUserId, isBoardOwner, onClose }) => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profiles, setProfiles] = useState({});

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newRole, setNewRole] = useState('MEMBER');
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [addSuccess, setAddSuccess] = useState('');

  const fetchMembers = useCallback(async () => {
    try {
      const { authApi } = await import('../api/authApi');
      const res = await boardApi.getMembers(boardId);
      const memberList = Array.isArray(res.data) ? res.data : [];
      setMembers(memberList);
      const profileMap = {};
      await Promise.all(
        memberList.map(async (m) => {
          try {
            const p = await authApi.getProfile(m.userId);
            profileMap[m.userId] = p.data;
          } catch {
            profileMap[m.userId] = { fullName: 'Unknown', email: '—' };
          }
        })
      );
      setProfiles(profileMap);
    } catch {
      setError('Failed to load members.');
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setAddError('');
    setSearchResults([]);
    setSelectedUser(null);
    try {
      const { authApi } = await import('../api/authApi');
      const res = await authApi.searchUsers(query.trim());
      const results = Array.isArray(res.data) ? res.data : [res.data];
      if (results.length === 0) setAddError('No users found.');
      else setSearchResults(results);
    } catch {
      setAddError('No users found.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedUser) return;
    setAdding(true);
    setAddError('');
    setAddSuccess('');
    try {
      await boardApi.addMember(boardId, { userId: selectedUser.userId, role: newRole });
      setAddSuccess(`${selectedUser.fullName || selectedUser.email} added as ${newRole}.`);
      setSelectedUser(null);
      setSearchResults([]);
      setQuery('');
      setLoading(true);
      await fetchMembers();
    } catch (err) {
      setAddError(err.response?.data?.message || 'Failed to add member.');
    } finally {
      setAdding(false);
    }
  };

  const handleRoleChange = async (memberId, userId, newRole) => {
    try {
      await boardApi.updateMemberRole(boardId, userId, { role: newRole });
      setMembers((prev) =>
        prev.map((m) => m.boardMemberId === memberId ? { ...m, role: newRole } : m)
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update role.');
    }
  };

  const handleRemove = async (userId) => {
    if (!window.confirm('Remove this member from the board?')) return;
    try {
      await boardApi.removeMember(boardId, userId);
      setMembers((prev) => prev.filter((m) => m.userId !== userId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove member.');
    }
  };

  const roleColors = {
    ADMIN: 'bg-indigo-100 text-indigo-600',
    MEMBER: 'bg-green-100 text-green-600',
    OBSERVER: 'bg-gray-100 text-gray-500',
  };

  const currentUserMember = members.find((m) => Number(m.userId) === Number(currentUserId));
  const canManageMembers = isBoardOwner || currentUserMember?.role === 'ADMIN';
  const canChangeRoles = isBoardOwner;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-5x1 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            Board Members
            {!loading && <span className="ml-2 text-sm font-normal text-gray-400">({members.length})</span>}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {canManageMembers && (
          <div className="mb-5 p-4 bg-gray-50 border border-gray-100 rounded-xl">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Add Member</p>

            {addError && (
              <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">
                ⚠️ {addError}
              </div>
            )}
            {addSuccess && (
              <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded-lg text-green-600 text-xs">
                ✅ {addSuccess}
              </div>
            )}

            <div className="flex gap-2 mb-3">
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setAddError(''); setAddSuccess(''); }}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search by name..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
              <button
                type="button"
                onClick={handleSearch}
                disabled={searching || !query.trim()}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition"
              >
                {searching ? '...' : 'Search'}
              </button>
            </div>

            {searchResults.length > 0 && (
              <div className="mb-3 border border-gray-100 rounded-xl overflow-hidden">
                {searchResults.map((user) => (
                  <div
                    key={user.userId}
                    onClick={() => { setSelectedUser(user); setSearchResults([]); setQuery(''); }}
                    className="flex items-center gap-3 p-2.5 cursor-pointer hover:bg-indigo-50 transition"
                  >
                    <div className="w-7 h-7 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xs flex-shrink-0">
                      {user.fullName?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800">{user.fullName || '—'}</p>
                      <p className="text-xs text-gray-400 truncate">{user.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedUser && (
              <div className="mb-3 p-2.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center gap-3">
                <div className="w-7 h-7 bg-indigo-200 rounded-full flex items-center justify-center text-indigo-700 font-bold text-xs flex-shrink-0">
                  {selectedUser.fullName?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800">{selectedUser.fullName}</p>
                  <p className="text-xs text-gray-400 truncate">{selectedUser.email}</p>
                </div>
                <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
              </div>
            )}

            <div className="flex gap-2">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              >
                <option value="OBSERVER">OBSERVER — Can view only</option>
                <option value="MEMBER">MEMBER — Can contribute</option>
                <option value="ADMIN">ADMIN — Can manage board</option>
              </select>
              <button
                type="button"
                onClick={handleAddMember}
                disabled={!selectedUser || adding}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                {adding ? 'Adding...' : 'Add'}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                <div className="w-10 h-10 bg-gray-200 rounded-full flex-shrink-0" />
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
                <div className="h-6 bg-gray-200 rounded w-16" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">⚠️ {error}</div>
        ) : members.length === 0 ? (
          <div className="text-center py-10">
            <div className="text-4xl mb-3">👥</div>
            <p className="text-sm text-gray-500">No members found on this board.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-100">
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
              <thead>
                <tr style={{ background: '#fafafa', borderBottom: '1px solid #f0f0f7' }}>
                  {['Member', 'Email', 'Role', 'Joined On', 'Actions'].map(col => (
                    <th key={col} style={{ padding: '9px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#9ca3af', letterSpacing: '0.03em' }}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.map((member, i) => {
                  const profile = profiles[member.userId] || {};
                  const isMe = Number(member.userId) === Number(currentUserId);
                  const roleMeta = {
                    ADMIN:    { bg: '#eef2ff', color: '#6366f1' },
                    MEMBER:   { bg: '#f0fdf4', color: '#16a34a' },
                    OBSERVER: { bg: '#fff7ed', color: '#ea580c' },
                  }[member.role] || { bg: '#f3f4f6', color: '#6b7280' };

                  return (
                    <tr key={member.boardMemberId}
                      style={{ borderBottom: i < members.length - 1 ? '1px solid #f7f7f7' : 'none', transition: 'background 0.1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      {/* Member */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                            {profile.fullName?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#1e1b4b' }}>
                            {profile.fullName || '—'}
                            {isMe && <span style={{ marginLeft: 5, fontSize: 11, color: '#6366f1', fontWeight: 400 }}>(You)</span>}
                          </span>
                        </div>
                      </td>
                      {/* Email */}
                      <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {profile.email || '—'}
                      </td>
                      {/* Role */}
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, background: roleMeta.bg, color: roleMeta.color, fontWeight: 600 }}>
                          {member.role}
                        </span>
                      </td>
                      {/* Joined On */}
                      <td style={{ padding: '12px 16px', fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap' }}>
                        {member.addedAt ? formatDate(member.addedAt) : '—'}
                      </td>
                      {/* Actions */}
                      <td style={{ padding: '12px 16px' }}>
                        {!isMe ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {canChangeRoles && (
                              <select value={member.role}
                                onChange={(e) => handleRoleChange(member.boardMemberId, member.userId, e.target.value)}
                                style={{ fontSize: 11, padding: '4px 8px', borderRadius: 7, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', outline: 'none', color: '#374151' }}>
                                <option value="OBSERVER">OBSERVER</option>
                                <option value="MEMBER">MEMBER</option>
                                <option value="ADMIN">ADMIN</option>
                              </select>
                            )}
                            {canManageMembers && (
                              <button onClick={() => handleRemove(member.userId)}
                                style={{ fontSize: 11, color: '#ef4444', background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 7, padding: '4px 10px', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                Remove
                              </button>
                            )}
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
          </div>
        )}

        <button onClick={onClose} className="w-full mt-5 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
          Close
        </button>
      </div>
    </div>
  );
};

// ─── Archived Lists Modal ───
const ArchivedListsModal = ({ boardId, onClose, onUnarchive }) => {
  const [archivedLists, setArchivedLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unarchiving, setUnarchiving] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await listApi.getArchivedByBoard(boardId);
        setArchivedLists(Array.isArray(res.data) ? res.data : []);
      } catch {
        setError('Failed to load archived lists.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [boardId]);

  const handleUnarchive = async (listId) => {
    setUnarchiving(listId);
    try {
      await listApi.unarchive(listId);
      setArchivedLists((prev) => prev.filter((l) => l.listId !== listId));
      onUnarchive();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to unarchive list.');
    } finally {
      setUnarchiving(null);
    }
  };

  const handleDelete = async (listId) => {
    if (!window.confirm('Permanently delete this list? All its cards will also be deleted. This cannot be undone.')) return;
    try {
      await listApi.delete(listId);
      setArchivedLists((prev) => prev.filter((l) => l.listId !== listId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete list.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            Archived Lists
            {!loading && <span className="ml-2 text-sm font-normal text-gray-400">({archivedLists.length})</span>}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="flex gap-2">
                  <div className="h-7 bg-gray-200 rounded w-20" />
                  <div className="h-7 bg-gray-200 rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">⚠️ {error}</div>
        ) : archivedLists.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📦</div>
            <p className="text-sm text-gray-500">No archived lists on this board.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {archivedLists.map((list) => (
              <div key={list.listId} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-700 truncate">{list.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Archived · {list.updatedAt ? formatDate(list.updatedAt) : '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <button
                    onClick={() => handleUnarchive(list.listId)}
                    disabled={unarchiving === list.listId}
                    className="text-xs bg-indigo-100 text-indigo-600 hover:bg-indigo-200 px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition"
                  >
                    {unarchiving === list.listId ? 'Restoring...' : '↩ Restore'}
                  </button>
                  <button
                    onClick={() => handleDelete(list.listId)}
                    className="text-xs bg-red-100 text-red-600 hover:bg-red-200 px-3 py-1.5 rounded-lg font-medium transition"
                  >
                    🗑 Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button onClick={onClose} className="w-full mt-5 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
          Close
        </button>
      </div>
    </div>
  );
};

const ArchivedCardsModal = ({ boardId, currentUserId, onClose, onUnarchive }) => {
  const [archivedCards, setArchivedCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unarchiving, setUnarchiving] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [cardsRes, membersRes] = await Promise.all([
          cardApi.getArchivedByBoard(boardId),
          boardApi.getMembers(boardId),
        ]);
        setArchivedCards(Array.isArray(cardsRes.data) ? cardsRes.data : []);
        const me = membersRes.data.find(
          (m) => Number(m.userId) === Number(currentUserId)
        );
        setIsAdmin(me?.role === 'ADMIN');
      } catch {
        setError('Failed to load archived cards.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [boardId, currentUserId]);

  const handleUnarchive = async (cardId) => {
    setUnarchiving(cardId);
    try {
      await cardApi.unarchive(cardId);
      setArchivedCards((prev) => prev.filter((c) => c.cardId !== cardId));
      onUnarchive();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to restore card.');
    } finally {
      setUnarchiving(null);
    }
  };

  const handleDelete = async (cardId) => {
    if (!window.confirm('Permanently delete this card? This cannot be undone.')) return;
    try {
      await cardApi.delete(cardId);
      setArchivedCards((prev) => prev.filter((c) => c.cardId !== cardId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete card.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            Archived Cards
            {!loading && (
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({archivedCards.length})
              </span>
            )}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {!loading && !isAdmin && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm flex items-center gap-2">
            <span>⚠️</span>
            <span>Only board Admins can restore or delete archived cards.</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="flex gap-2">
                  <div className="h-7 bg-gray-200 rounded w-20" />
                  <div className="h-7 bg-gray-200 rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            ⚠️ {error}
          </div>
        ) : archivedCards.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📦</div>
            <p className="text-sm text-gray-500">No archived cards on this board.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {archivedCards.map((card) => (
              <div
                key={card.cardId}
                className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-700 truncate">{card.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {card.priority && (
                      <span className="mr-2">🔴 {card.priority}</span>
                    )}
                    {card.dueDate && (
                      <span>🗓 {card.dueDate.split('T')[0]}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  {isAdmin ? (
                    <>
                      <button
                        onClick={() => handleUnarchive(card.cardId)}
                        disabled={unarchiving === card.cardId}
                        className="text-xs bg-indigo-100 text-indigo-600 hover:bg-indigo-200 px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition"
                      >
                        {unarchiving === card.cardId ? 'Restoring...' : '↩ Restore'}
                      </button>
                      <button
                        onClick={() => handleDelete(card.cardId)}
                        className="text-xs bg-red-100 text-red-600 hover:bg-red-200 px-3 py-1.5 rounded-lg font-medium transition"
                      >
                        🗑 Delete
                      </button>
                    </>
                  ) : (
                    <span style={{ fontSize: 12, color: '#9ca3af', fontStyle: 'italic' }}>
                      View only
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full mt-5 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
        >
          Close
        </button>
      </div>
    </div>
  );
};

// ─── Move List Modal ───
const MoveListModal = ({ list, currentBoardId, workspaceId, onClose, onMove }) => {
  const [boards, setBoards] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [loading, setLoading] = useState(true);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workspaceId) return;
    const fetchBoards = async () => {
      try {
        const res = await boardApi.getByWorkspace(workspaceId);
        // exclude the current board from the target options
        const others = res.data.filter(
          (b) => b.boardId !== parseInt(currentBoardId)
        );
        setBoards(others);
        if (others.length > 0) setSelectedBoardId(String(others[0].boardId));
      } catch {
        setError('Failed to load boards in this workspace.');
      } finally {
        setLoading(false);
      }
    };
    fetchBoards();
  }, [workspaceId, currentBoardId]);

  const handleMove = async () => {
    if (!selectedBoardId) return;
    setMoving(true);
    setError('');
    try {
      await listApi.move(list.listId, {
        targetBoardId: parseInt(selectedBoardId),
      });
      onMove(list.listId);   // dispatch removeList from parent
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to move list.');
    } finally {
      setMoving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">Move List</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Moving <span className="font-medium text-gray-700">"{list.name}"</span> to another board in this workspace.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse h-10 bg-gray-100 rounded-lg" />
            ))}
          </div>
        ) : boards.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-3xl mb-2">📋</div>
            <p className="text-sm text-gray-500">
              No other boards available in this workspace.
            </p>
          </div>
        ) : (
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Target Board
            </label>
            <select
              value={selectedBoardId}
              onChange={(e) => setSelectedBoardId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            >
              {boards.map((board) => (
                <option key={board.boardId} value={board.boardId}>
                  {board.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleMove}
            disabled={moving || loading || boards.length === 0}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {moving ? 'Moving...' : '↗️ Move List'}
          </button>
        </div>
      </div>
    </div>
  );
};

const LIST_COLOR_PRESETS = [
  { value: '',        bg: '#ebecf0' },
  { value: '#6366f1', bg: '#6366f1' },
  { value: '#0ea5e9', bg: '#0ea5e9' },
  { value: '#10b981', bg: '#10b981' },
  { value: '#f59e0b', bg: '#f59e0b' },
  { value: '#ef4444', bg: '#ef4444' },
  { value: '#8b5cf6', bg: '#8b5cf6' },
  { value: '#f97316', bg: '#f97316' },
  { value: '#14b8a6', bg: '#14b8a6' },
  { value: '#ec4899', bg: '#ec4899' },
  { value: '#64748b', bg: '#64748b' },
  { value: '#1e293b', bg: '#1e293b' },
];

// ─── Labels Manager Panel ───
const LabelsManagerPanel = ({ boardId, onClose }) => {
  const dispatch = useDispatch();
  const { labels } = useSelector((s) => s.board);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#6366f1');
  const [creating, setCreating] = useState(false);
  const [editingLabel, setEditingLabel] = useState(null);
  const [deletingLabel, setDeletingLabel] = useState(null);

  const PRESET_COLORS = [
    '#6366f1', '#ec4899', '#8b5cf6', '#10b981',
    '#f59e0b', '#06b6d4', '#ef4444', '#f97316',
    '#14b8a6', '#3b82f6', '#64748b', '#1e293b',
  ];

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await labelApi.create({ name: newName.trim(), color: newColor, boardId: parseInt(boardId) });
      dispatch(addLabel(res.data));
      setNewName('');
      setNewColor('#6366f1');
      setShowCreate(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create label.');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (labelId) => {
    if (!editingLabel?.name?.trim()) return;
    try {
      const res = await labelApi.update(labelId, { name: editingLabel.name.trim(), color: editingLabel.color });
      dispatch(updateLabel(res.data));
      setEditingLabel(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update label.');
    }
  };

  const handleDelete = async (labelId) => {
    if (!window.confirm('Delete this label from the entire board? It will be removed from all cards.')) return;
    setDeletingLabel(labelId);
    try {
      await labelApi.delete(labelId);
      dispatch(removeLabel(labelId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete label.');
    } finally {
      setDeletingLabel(null);
    }
  };

  return (
    <div style={{
      position: 'absolute', top: 56, right: 0, width: 360,
      background: '#fff', borderRadius: 14,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      border: '1px solid #f0f0f7', zIndex: 30,
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px', borderBottom: '1px solid #f0f0f7' }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Labels</span>
        <button
          onClick={() => { setShowCreate(true); setNewName(''); setNewColor('#6366f1'); }}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
        >
          + Create Label
        </button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #f0f0f7', background: '#fafafa' }}>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              {/* Color preview circle */}
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: newColor, flexShrink: 0, border: '2px solid #e5e7eb' }} />
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Label name e.g. Bug, Urgent..."
                style={{ flex: 1, padding: '8px 12px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 13, outline: 'none', color: '#111827' }}
                onFocus={e => e.target.style.borderColor = '#6366f1'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>
            {/* Color swatches */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {PRESET_COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setNewColor(c)}
                  style={{
                    width: 28, height: 28, borderRadius: '50%', background: c,
                    border: newColor === c ? '3px solid #111827' : '2px solid transparent',
                    cursor: 'pointer', flexShrink: 0,
                    boxShadow: newColor === c ? '0 0 0 2px #fff, 0 0 0 4px #6366f1' : 'none',
                    transform: newColor === c ? 'scale(1.15)' : 'scale(1)',
                    transition: 'all 0.1s',
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" disabled={creating || !newName.trim()}
                style={{ flex: 1, padding: '8px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: creating || !newName.trim() ? 0.6 : 1 }}>
                {creating ? 'Creating...' : 'Create'}
              </button>
              <button type="button" onClick={() => setShowCreate(false)}
                style={{ padding: '8px 14px', background: '#fff', color: '#6b7280', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Labels List */}
      <div style={{ maxHeight: 400, overflowY: 'auto' }}>
        {labels.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#9ca3af' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🏷️</div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>No labels yet</div>
            <div style={{ fontSize: 12, marginTop: 4 }}>Create your first label above</div>
          </div>
        ) : (
          labels.map((label) => (
            <div key={label.labelId}>
              {editingLabel?.labelId === label.labelId ? (
                // Edit mode
                <div style={{ padding: '12px 18px', borderBottom: '1px solid #f7f7f7', background: '#fafafa' }}>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: editingLabel.color, flexShrink: 0, border: '2px solid #e5e7eb' }} />
                    <input
                      autoFocus
                      value={editingLabel.name}
                      onChange={(e) => setEditingLabel({ ...editingLabel, name: e.target.value })}
                      style={{ flex: 1, padding: '8px 12px', border: '1.5px solid #6366f1', borderRadius: 8, fontSize: 13, outline: 'none', color: '#111827' }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    {PRESET_COLORS.map((c) => (
                      <button key={c} type="button" onClick={() => setEditingLabel({ ...editingLabel, color: c })}
                        style={{
                          width: 28, height: 28, borderRadius: '50%', background: c,
                          border: editingLabel.color === c ? '3px solid #111827' : '2px solid transparent',
                          cursor: 'pointer', flexShrink: 0,
                          boxShadow: editingLabel.color === c ? '0 0 0 2px #fff, 0 0 0 4px #6366f1' : 'none',
                          transform: editingLabel.color === c ? 'scale(1.15)' : 'scale(1)',
                          transition: 'all 0.1s',
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => handleUpdate(label.labelId)}
                      style={{ flex: 1, padding: '8px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      Save
                    </button>
                    <button onClick={() => setEditingLabel(null)}
                      style={{ padding: '8px 14px', background: '#fff', color: '#6b7280', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                // Normal mode
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: '1px solid #f7f7f7', transition: 'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                  {/* Color dot */}
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: label.color, flexShrink: 0 }} />
                  {/* Name + hex */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{label.name}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 1 }}>{label.color}</div>
                  </div>
                  {/* Edit button */}
                  <button onClick={() => setEditingLabel({ labelId: label.labelId, name: label.name, color: label.color })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 6, borderRadius: 6, display: 'flex', alignItems: 'center' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.color = '#374151'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#9ca3af'; }}>
                    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.293-6.293a1 1 0 011.414 0l1.586 1.586a1 1 0 010 1.414L12 16H9v-3z"/>
                    </svg>
                  </button>
                  {/* Delete button */}
                  <button onClick={() => handleDelete(label.labelId)} disabled={deletingLabel === label.labelId}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 6, borderRadius: 6, display: 'flex', alignItems: 'center' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.color = '#ef4444'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#9ca3af'; }}>
                    {deletingLabel === label.labelId ? '⏳' : (
                      <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4h6v3M3 7h18"/>
                      </svg>
                    )}
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ─── Add List Inline ───
const AddListForm = ({ boardId, onAdd }) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('');
  const [loading, setLoading] = useState(false);

  const PRESET_COLORS = [
    { value: '',        bg: '#ebecf0' },
    { value: '#6366f1', bg: '#6366f1' },
    { value: '#0ea5e9', bg: '#0ea5e9' },
    { value: '#10b981', bg: '#10b981' },
    { value: '#f59e0b', bg: '#f59e0b' },
    { value: '#ef4444', bg: '#ef4444' },
    { value: '#8b5cf6', bg: '#8b5cf6' },
    { value: '#f97316', bg: '#f97316' },
    { value: '#14b8a6', bg: '#14b8a6' },
    { value: '#ec4899', bg: '#ec4899' },
    { value: '#64748b', bg: '#64748b' },
    { value: '#1e293b', bg: '#1e293b' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await listApi.create({ name, boardId, color: color || null });
      onAdd(res.data);
      setName('');
      setColor('');
      setOpen(false);
    } catch {}
    finally { setLoading(false); }
  };

  if (!open) return (
    <div
      onClick={() => setOpen(true)}
      style={{ minWidth: 272, height: 44, background: 'rgba(255,255,255,0.24)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6, padding: '0 14px', cursor: 'pointer', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', transition: 'background 0.15s' }}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.36)'}
      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.24)'}
    >
      <span className="text-lg">+</span> Add another list
    </div>
  );

  return (
    <div style={{ minWidth: 272, background: '#fff', borderRadius: 12, padding: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }}>
      {/* Name input */}
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
        style={{
          width: '100%', padding: '8px 10px', marginBottom: 10,
          border: '1.5px solid #e5e7eb', borderRadius: 8,
          fontSize: 13, color: '#1e1b4b', outline: 'none',
          boxSizing: 'border-box', fontFamily: 'inherit',
        }}
        onFocus={e => e.target.style.borderColor = '#6366f1'}
        onBlur={e => e.target.style.borderColor = '#e5e7eb'}
        placeholder="Enter list name..."
      />

      {/* Color label */}
      <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.08em', marginBottom: 6 }}>
        COLUMN COLOR
      </div>

      {/* Color preview bar */}
      <div style={{
        height: 6, borderRadius: 4, marginBottom: 8,
        background: color || '#ebecf0',
        transition: 'background 0.2s',
      }} />

      {/* Color swatches */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
        {LIST_COLOR_PRESETS.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setColor(c.value)}
            style={{
              width: 22, height: 22, borderRadius: '50%',
              background: c.bg, border: 'none', cursor: 'pointer',
              flexShrink: 0, transition: 'transform 0.1s, box-shadow 0.1s',
              boxShadow: color === c.value
                ? '0 0 0 2px #fff, 0 0 0 4px #6366f1'
                : '0 1px 3px rgba(0,0,0,0.15)',
              transform: color === c.value ? 'scale(1.2)' : 'scale(1)',
            }}
          />
        ))}
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          onClick={handleSubmit}
          disabled={loading || !name.trim()}
          style={{
            flex: 1, padding: '7px 0', background: '#6366f1',
            color: '#fff', border: 'none', borderRadius: 8,
            fontSize: 13, fontWeight: 700, cursor: 'pointer',
            opacity: loading || !name.trim() ? 0.5 : 1,
            fontFamily: 'inherit',
          }}
        >
          {loading ? '...' : 'Add List'}
        </button>
        <button
          onClick={() => { setOpen(false); setName(''); setColor(''); }}
          style={{
            padding: '7px 12px', background: 'transparent',
            color: '#6b7280', border: '1.5px solid #e5e7eb',
            borderRadius: 8, fontSize: 13, cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
};

// ─── Add Card Inline ───
const AddCardForm = ({ listId, boardId, onAdd }) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await cardApi.create({ 
        title: title.trim(), 
        listId, 
        boardId    // ← add this
      });
      onAdd(res.data);
      setTitle('');
      setOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add card.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return (
    <button
      onClick={() => setOpen(true)}
      style={{ width: '100%', textAlign: 'left', fontSize: 13, color: '#000000', background: 'none', border: 'none', cursor: 'pointer', padding: '6px 8px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 500 }}
      onMouseEnter={e => { e.currentTarget.style.background = '#d6d8e7'; e.currentTarget.style.color = '#172b4d'; }}
      onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#000000'; }}
    >
      <span>+</span> Add card
    </button>
  );

  return (
    <div className="mt-2">
      <textarea
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) handleSubmit(e); }}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
        placeholder="Enter a title for this card..."
        rows={2}
      />
      {error && (
        <p className="text-xs text-red-500 mt-1">{error}</p>
      )}
      <div className="flex gap-2 mt-2">
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50"
        >
          {loading ? '...' : 'Add card'}
        </button>
        <button 
          onClick={() => { setOpen(false); setError(''); }} 
          className="text-gray-400 hover:text-gray-600 px-2"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

// ─── Card Item ───
const CardItem = ({ card, index, onClick }) => {
  return (
    <Draggable draggableId={String(card.cardId)} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={onClick}
          style={{
            background: '#fff',
            borderRadius: 9,
            padding: '10px 12px',
            marginBottom: 8,
            cursor: 'pointer',
            boxShadow: snapshot.isDragging
              ? '0 8px 24px rgba(99,102,241,0.18)'
              : '0 1px 3px rgba(0,0,0,0.08)',
            border: '1px solid #e8e9ef',
            transform: snapshot.isDragging ? 'rotate(1.5deg)' : 'none',
            transition: 'box-shadow 0.15s, border-color 0.15s',
            ...provided.draggableProps.style,
          }}
          onMouseEnter={e => {
            if (!snapshot.isDragging) {
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(99,102,241,0.12)';
              e.currentTarget.style.borderColor = '#c7d2fe';
            }
          }}
          onMouseLeave={e => {
            if (!snapshot.isDragging) {
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';
              e.currentTarget.style.borderColor = '#e8e9ef';
            }
          }}
        >
          {card.labels?.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {card.labels.map((label) => (
                <span
                  key={label.labelId}
                  style={{ backgroundColor: label.color, padding: '2px 9px', borderRadius: 4, fontSize: 11, fontWeight: 600, color: '#fff', letterSpacing: '0.01em' }}
                >
                  {label.name}
                </span>
              ))}
            </div>
          )}
          <p style={{ fontSize: 13, color: '#172b4d', fontWeight: 600, lineHeight: 1.4, margin: '4px 0 0' }}>{card.title}</p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {card.priority && (
              <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 5, fontWeight: 600, background: (PRIORITY_COLORS[card.priority] || {}).bg || '#f3f4f6', color: (PRIORITY_COLORS[card.priority] || {}).color || '#6b7280', border: `1px solid ${(PRIORITY_COLORS[card.priority] || {}).border || '#e5e7eb'}` }}>
                {card.priority}
              </span>
            )}
            {card.status && card.status !== 'TO_DO' && (
              <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 5, fontWeight: 600, background: (STATUS_COLORS[card.status] || {}).bg || '#f3f4f6', color: (STATUS_COLORS[card.status] || {}).color || '#6b7280', border: `1px solid ${(STATUS_COLORS[card.status] || {}).border || '#e5e7eb'}` }}>
                {card.status.replace('_', ' ')}
              </span>
            )}
            {card.dueDate && (
              <span style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 3, color: card.isOverdue ? '#ef4444' : '#6b7280', background: card.isOverdue ? '#fee2e2' : '#f3f4f6', padding: '2px 6px', borderRadius: 5, fontWeight: 500 }}>
                <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18"/></svg>
                {formatDate(card.dueDate)}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              {card.commentCount > 0 && <span>💬 {card.commentCount}</span>}
              {card.attachmentCount > 0 && <span>📎 {card.attachmentCount}</span>}
              {card.checklistProgress && <span>☑ {card.checklistProgress}</span>}
            </div>
            {card.assigneeName && (
              <div
                className="w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                title={card.assigneeName}
              >
                {card.assigneeName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
};

// ─── List Column ───
const ListColumn = ({ list, index, onCardClick, onCardAdd, onArchive, onRename, onMove, currentBoardId, workspaceId, isBoardOwner, onListRefresh }) => {
  const [showOptions, setShowOptions] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(list.name);
  const [newColor, setNewColor] = useState(list.color || '');
  const [renameLoading, setRenameLoading] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);

  const PRESET_COLORS = [
    { value: '',        label: 'None',    bg: '#ebecf0', text: '#5e6c84' },
    { value: '#6366f1', label: 'Indigo',  bg: '#6366f1', text: '#fff' },
    { value: '#0ea5e9', label: 'Blue',    bg: '#0ea5e9', text: '#fff' },
    { value: '#10b981', label: 'Green',   bg: '#10b981', text: '#fff' },
    { value: '#f59e0b', label: 'Amber',   bg: '#f59e0b', text: '#fff' },
    { value: '#ef4444', label: 'Red',     bg: '#ef4444', text: '#fff' },
    { value: '#8b5cf6', label: 'Purple',  bg: '#8b5cf6', text: '#fff' },
    { value: '#f97316', label: 'Orange',  bg: '#f97316', text: '#fff' },
    { value: '#14b8a6', label: 'Teal',    bg: '#14b8a6', text: '#fff' },
    { value: '#ec4899', label: 'Pink',    bg: '#ec4899', text: '#fff' },
    { value: '#64748b', label: 'Slate',   bg: '#64748b', text: '#fff' },
    { value: '#1e293b', label: 'Dark',    bg: '#1e293b', text: '#fff' },
  ];

  const activeColor = newColor || '#ebecf0';
  const isColorDark = newColor && newColor !== '';

  const handleRename = async () => {
    if (!newName.trim()) {
      setIsRenaming(false);
      setNewName(list.name);
      return;
    }
    // Only call API if something changed
    if (newName.trim() === list.name && newColor === (list.color || '')) {
      setIsRenaming(false);
      return;
    }
    setRenameLoading(true);
    try {
      const payload = { name: newName.trim(), color: newColor || null };
      const res = await listApi.update(list.listId, payload);
      if (onRename) onRename(res.data);
      setIsRenaming(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update list.');
      setNewName(list.name);
      setNewColor(list.color || '');
      setIsRenaming(false);
    } finally {
      setRenameLoading(false);
    }
  };

  const handleCancelRename = () => {
    setIsRenaming(false);
    setNewName(list.name);
    setNewColor(list.color || '');
  };

  // Column header background
  const columnHeaderStyle = list.color
    ? { background: list.color }
    : { background: '#ebecf0' };
  const headerTextColor = list.color ? '#fff' : '#172b4d';
  const headerSubColor = list.color ? 'rgba(255,255,255,0.75)' : '#5e6c84';

  return (
    <Draggable draggableId={`list-${list.listId}`} index={index}>
      {(provided) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className="min-w-[272px] max-w-[272px] rounded-xl flex flex-col max-h-[calc(100vh-160px)]"
          style={{
            ...provided.draggableProps.style,
            background: list.color || '#ebecf0',
          }}
        >
          {/* ─── Column Header ─── */}
          <div
            {...provided.dragHandleProps}
            style={{ ...columnHeaderStyle, padding: '10px 12px 8px', borderRadius: '10px 10px 0 0', cursor: 'grab', transition: 'background 0.2s', userSelect: 'none' }}
          >
            {isRenaming ? (
              // ── Edit mode ──
              <div>
                {/* Name input */}
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRename();
                    if (e.key === 'Escape') handleCancelRename();
                  }}
                  disabled={renameLoading}
                  style={{
                    width: '100%', padding: '5px 8px', marginBottom: 8,
                    border: '2px solid rgba(255,255,255,0.6)', borderRadius: 6,
                    fontSize: 13, fontWeight: 600, color: '#1e1b4b',
                    background: 'rgba(255,255,255,0.95)', outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  placeholder="List name..."
                />

                {/* Color label */}
                <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.85)', letterSpacing: '0.08em', marginBottom: 6 }}>
                  COLUMN COLOR
                </div>

                {/* Color swatches */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                  {LIST_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setNewColor(c.value)}
                      title={c.label}
                      style={{
                        width: 22, height: 22, borderRadius: '50%',
                        background: c.bg, border: 'none', cursor: 'pointer',
                        flexShrink: 0, transition: 'transform 0.1s, box-shadow 0.1s',
                        boxShadow: newColor === c.value
                          ? '0 0 0 2px #fff, 0 0 0 4px #6366f1'
                          : '0 1px 3px rgba(0,0,0,0.2)',
                        transform: newColor === c.value ? 'scale(1.2)' : 'scale(1)',
                      }}
                    />
                  ))}
                </div>

                {/* Save / Cancel */}
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    onClick={handleRename}
                    disabled={renameLoading}
                    style={{
                      flex: 1, padding: '5px 0', background: 'rgba(255,255,255,0.95)',
                      color: '#6366f1', border: 'none', borderRadius: 6,
                      fontSize: 12, fontWeight: 700, cursor: 'pointer',
                      opacity: renameLoading ? 0.6 : 1,
                    }}
                  >
                    {renameLoading ? '...' : '✓ Save'}
                  </button>
                  <button
                    onClick={handleCancelRename}
                    style={{
                      padding: '5px 10px', background: 'transparent',
                      color: 'rgba(255,255,255,0.8)', border: '1px solid rgba(255,255,255,0.4)',
                      borderRadius: 6, fontSize: 12, cursor: 'pointer',
                    }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ) : (
              // ── Normal mode ──
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ fontWeight: 700, fontSize: 13, color: headerTextColor, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {list.name}
                  <span style={{
                    fontSize: 12, fontWeight: 700,
                    color: headerSubColor,
                    background: list.color ? 'rgba(0,0,0,0.15)' : '#dfe1e6',
                    borderRadius: 10, padding: '1px 7px'
                  }}>
                    {list.cards?.length || 0}
                  </span>
                </h3>
                <div className="relative">
                  <button
                    onClick={() => setShowOptions(!showOptions)}
                    style={{
                      color: headerSubColor, background: 'transparent', border: 'none',
                      cursor: 'pointer', fontSize: 18, width: 26, height: 26,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      borderRadius: 4,
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.1)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    ···
                  </button>
                  {showOptions && (
                    <div className="absolute right-0 top-7 bg-white border border-gray-100 rounded-xl shadow-lg z-10 w-40 py-1">
                      <button
                        onClick={() => { setShowOptions(false); setIsRenaming(true); }}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        ✏️ Rename & Color
                      </button>
                      <button
                        onClick={async () => {
                          if (!window.confirm(`Archive "${list.name}"?`)) return;
                          setShowOptions(false);
                          setArchiving(true);
                          try {
                            await listApi.archive(list.listId);
                            onArchive(list.listId);
                          } catch (err) {
                            alert(err.response?.data?.message || 'Failed to archive list.');
                          } finally {
                            setArchiving(false);
                          }
                        }}
                        disabled={archiving}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50"
                      >
                        {archiving ? '⏳ Archiving...' : '📦 Archive List'}
                      </button>
                      {isBoardOwner && (
                        <button
                          onClick={() => { setShowOptions(false); setShowMoveModal(true); }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                        >
                          ↗️ Move List
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ─── Cards Droppable ─── */}
          <Droppable droppableId={String(list.listId)} type="card">
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                style={{
                  flex: 1,
                  padding: '0 6px 6px',
                  minHeight: 8,
                  background: snapshot.isDraggingOver
                    ? (list.color ? 'rgba(0,0,0,0.1)' : '#d6d8e7')
                    : 'transparent',
                  borderRadius: snapshot.isDraggingOver ? '0 0 10px 10px' : 0,
                  transition: 'background 0.15s',
                }}
              >
                {(list.cards || []).map((card, cardIndex) => (
                  <CardItem
                    key={card.cardId}
                    card={card}
                    index={cardIndex}
                    onClick={() => onCardClick(card)}
                  />
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>

          {/* ─── Add Card ─── */}
          <div className="px-2 pb-2">
            <AddCardForm
              listId={list.listId}
              boardId={parseInt(currentBoardId)}
              onAdd={(card) => {
                onCardAdd(card, list.listId);
                onListRefresh(list.listId);
              }}
            />
          </div>

          {/* ─── Move List Modal ─── */}
          {showMoveModal && (
            <MoveListModal
              list={list}
              currentBoardId={currentBoardId}
              workspaceId={workspaceId}
              onClose={() => setShowMoveModal(false)}
              onMove={(listId) => {
                onMove(listId);
                setShowMoveModal(false);
              }}
            />
          )}
        </div>
      )}
    </Draggable>
  );
};

// ─── Main Board Page ───
const BoardPage = () => {
  const { boardId } = useParams();
  const dispatch = useDispatch();
  const { currentBoard, lists } = useSelector((s) => s.board);
  const { userId, role } = useSelector((s) => s.auth);
  const [selectedCard, setSelectedCard] = useState(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showArchivedListsModal, setShowArchivedListsModal] = useState(false);
  const [showArchivedCardsModal, setShowArchivedCardsModal] = useState(false);
  const [showSearch, setShowSearch] = useState(false);           
  const [searchQuery, setSearchQuery] = useState('');            
  const [searchResults, setSearchResults] = useState([]);        
  const [searchLoading, setSearchLoading] = useState(false);
  const [showLabelsPanel, setShowLabelsPanel] = useState(false);  
  const navigate = useNavigate();
  
  const listsRef = useRef(lists);
  listsRef.current = lists;

  const isBoardOwner = Number(currentBoard?.createdById) === Number(userId)
    || role === 'PLATFORM_ADMIN';
  const isClosed = currentBoard?.closed === true;
  const boardBackground = currentBoard?.background || '#1d2b3a';
  const isImageUrl = boardBackground.startsWith('http') || boardBackground.startsWith('/');
  const backgroundStyle = isImageUrl
    ? { backgroundImage: `url(${boardBackground})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: boardBackground };

  const [isWorkspaceAdmin, setIsWorkspaceAdmin] = useState(false);
  useEffect(() => {
    if (!currentBoard?.workspaceId || !userId) return;
    const checkWorkspaceRole = async () => {
      try {
        const { workspaceApi } = await import('../api/workspaceApi');
        const res = await workspaceApi.getMembers(currentBoard.workspaceId);
        const me = res.data.find((m) => Number(m.userId) === Number(userId));
        if (me?.role === 'ADMIN') setIsWorkspaceAdmin(true);
      } catch {
        setIsWorkspaceAdmin(false);
      }
    };
    checkWorkspaceRole();
  }, [currentBoard?.workspaceId, userId]);

  useNotifications();

  const loadBoard = useCallback(async () => {
    try {
      const [boardRes, listsRes, cardsRes, labelsRes] = await Promise.all([
        boardApi.getById(boardId),
        listApi.getByBoard(boardId),
        cardApi.getByBoard(boardId),
        labelApi.getByBoard(boardId).catch(() => ({ data: [] })),
      ]);
      const cardsGrouped = cardsRes.data.reduce((acc, card) => {
        if (!acc[card.listId]) acc[card.listId] = [];
        acc[card.listId].push(card);
        return acc;
      }, {});

      const allCards = cardsRes.data;
      const assigneeIds = [...new Set(allCards.map((c) => c.assigneeId).filter(Boolean))];

      const profileMap = {};
      await Promise.all(
        assigneeIds.map(async (id) => {
          try {
            const { authApi } = await import('../api/authApi');
            const res = await authApi.getProfile(id);
            profileMap[id] = res.data.fullName;
          } catch {
            profileMap[id] = null;
          }
        })
      );

      const listsWithCards = listsRes.data.map((list) => ({
        ...list,
        cards: (cardsGrouped[list.listId] || [])
          .sort((a, b) => a.position - b.position)
          .map((card) => ({
            ...card,
            assigneeName: profileMap[card.assigneeId] || null,
          })),
      }));

      dispatch(setCurrentBoard(boardRes.data));
      dispatch(setLists(listsWithCards));
      dispatch(setLabels(labelsRes.data));
    } catch (err) {
      console.error('Failed to load board', err);
    }
  }, [boardId, dispatch]);

  const refreshList = useCallback(async (listId) => {
    try {
      const res = await cardApi.getByList(listId);
      dispatch(setCardsForList({
        listId,
        cards: res.data,
      }));
    } catch (err) {
      console.error('Failed to refresh list:', err);
    }
  }, [dispatch]);

  useEffect(() => { loadBoard(); }, [loadBoard]);

  const handleCardAdd = (card, listId) => {
    dispatch(addCard({ ...card, listId }));
    refreshList(listId);
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    try {
      const res = await cardApi.search(boardId, query.trim());
      setSearchResults(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Search failed:', err);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleListAdd = (list) => {
    dispatch(addList(list));
  };

  const onDragEnd = useCallback((result) => {
    const { destination, source, draggableId, type } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const currentLists = listsRef.current;

    if (type === 'list') {
      const originalLists = Array.from(currentLists);
      const newLists = Array.from(currentLists);
      const [removed] = newLists.splice(source.index, 1);
      newLists.splice(destination.index, 0, removed);
      dispatch(setLists(newLists));

      listApi.reorder(parseInt(boardId), newLists.map((l) => l.listId))
        .catch(() => {
          dispatch(setLists(originalLists));
          alert('Failed to reorder lists. Please try again.');
        });
      return;
    }

    // ── Card drag ──
    const cardId = parseInt(draggableId);
    const sourceListId = parseInt(source.droppableId);
    const destListId = parseInt(destination.droppableId);
    const sourceList = currentLists.find((l) => l.listId === sourceListId);
    const destList = currentLists.find((l) => l.listId === destListId);

    if (!sourceList || !destList) return;

    // Optimistic update
    const newLists = currentLists.map((list) => {
      if (list.listId === sourceListId && list.listId === destListId) {
        // same list reorder
        const newCards = Array.from(list.cards);
        const [removed] = newCards.splice(source.index, 1);
        newCards.splice(destination.index, 0, removed);
        return { ...list, cards: newCards };
      }
      if (list.listId === sourceListId) {
        const newCards = Array.from(list.cards);
        newCards.splice(source.index, 1);
        return { ...list, cards: newCards };
      }
      if (list.listId === destListId) {
        const newCards = Array.from(list.cards);
        const cardToMove = sourceList.cards[source.index];
        newCards.splice(destination.index, 0, cardToMove);
        return { ...list, cards: newCards };
      }
      return list;
    });
    dispatch(setLists(newLists));

    // Persist to backend
    if (sourceListId === destListId) {
      // same list — reorder
      const reorderedCards = newLists
        .find((l) => l.listId === destListId)?.cards || [];
      cardApi.reorder(destListId, { orderedIds: reorderedCards.map((c) => c.cardId) })
        .catch(() => dispatch(setLists(currentLists)));
    } else {
      // cross-list — move
      cardApi.move(cardId, {
        targetListId: destListId,
        targetBoardId: parseInt(boardId),
        position: destination.index + 1,
      }).catch(() => dispatch(setLists(currentLists)));
    }
  }, [boardId, dispatch]);
  
  return (
    <div className="min-h-screen flex flex-col" style={{ ...backgroundStyle, fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <Navbar />

      {/* ── Board Header ── */}
      <div style={{ background: '#243447', borderBottom: '1px solid #2e3f52', padding: '0 24px', display: 'flex', alignItems: 'center', height: 56, gap: 12 }}>
        {/* Board name + star */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h1 style={{ fontSize: 17, fontWeight: 800, color: '#ffffff', margin: 0 }}>{currentBoard?.name}</h1>
          {currentBoard?.description && (
            <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 8 }}>
              {currentBoard.description}
            </span>
          )}
          {isClosed && (
            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: '#fee2e2', color: '#dc2626', fontWeight: 600 }}>Closed</span>
          )}
        </div>

        <div style={{ width: 1, height: 24, background: '#2e3f52', margin: '0 4px' }} />

        {/* Visibility badge */}
        <span style={{ fontSize: 12, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
          {currentBoard?.visibility === 'PUBLIC' ? (
            <><svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 010 20"/></svg> Public</>
          ) : (
            <><svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4"/></svg> Private</>
          )}
        </span>

        <div style={{ flex: 1 }} />

        {/* Right side actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>

          {/* Search */}
          <button onClick={() => { setShowSearch(p => !p); setSearchQuery(''); setSearchResults([]); }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: showSearch ? '#334d66' : '#2e4057', border: '1px solid #3a5068', borderRadius: 8, fontSize: 13, color: '#e2e8f0', cursor: 'pointer', fontWeight: 500 }}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35"/></svg>
            Search
          </button>

          {/* Labels */}
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowLabelsPanel(p => !p)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: showLabelsPanel ? '#334d66' : '#2e4057', border: '1px solid #3a5068', borderRadius: 8, fontSize: 13, color: '#e2e8f0', cursor: 'pointer', fontWeight: 500 }}>
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-5 5a2 2 0 01-2.828 0l-7-7A2 2 0 013 10V5a2 2 0 012-2z"/>
              </svg>
              Labels
            </button>
            {showLabelsPanel && (
              <LabelsManagerPanel
                boardId={boardId}
                onClose={() => setShowLabelsPanel(false)}
              />
            )}
          </div>

          {/* Members avatars + button */}
          <button onClick={() => setShowMembersModal(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: '#2e4057', border: '1px solid #3a5068', borderRadius: 8, fontSize: 13, color: '#e2e8f0', cursor: 'pointer', fontWeight: 500 }}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M17 20h5v-2a4 4 0 00-5-3.5M9 20H4v-2a4 4 0 015-3.5m0 0a4 4 0 118 0"/></svg>
            Members
          </button>

          {/* More ··· */}
          <div className="relative">
            <button onClick={() => setShowMoreMenu(p => !p)}
              style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2e4057', border: '1px solid #3a5068', borderRadius: 8, cursor: 'pointer', fontSize: 16, color: '#e2e8f0', fontWeight: 700 }}>
              ···
            </button>
            {showMoreMenu && (
              <div className="absolute right-0 top-9 bg-white border border-gray-100 rounded-xl shadow-lg z-20 w-52 py-1">
                {isBoardOwner && !isClosed && (
                  <button onClick={() => { setShowMoreMenu(false); setShowEditModal(true); }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    ✏️ Edit Board Settings
                  </button>
                )}
                {(isBoardOwner || isWorkspaceAdmin) && (
                  <button onClick={() => { setShowMoreMenu(false); setShowAnalyticsModal(true); }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    📊 View Analytics
                  </button>
                )}
                {isBoardOwner && (
                  <button onClick={() => { setShowMoreMenu(false); setShowArchivedListsModal(true); }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    📦 Archived Lists
                  </button>
                )}
                <button onClick={() => { setShowMoreMenu(false); setShowArchivedCardsModal(true); }}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                  🗃 Archived Cards
                </button>
                {isBoardOwner && !isClosed && (
                  <button onClick={async () => {
                    setShowMoreMenu(false);
                    if (!window.confirm('Close this board?')) return;
                    try { await boardApi.closeBoard(boardId); dispatch(setCurrentBoard({ ...currentBoard, closed: true })); }
                    catch (err) { alert(err.response?.data?.message || 'Failed to close board.'); }
                  }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    📦 Close Board
                  </button>
                )}
                {isBoardOwner && isClosed && (
                  <button onClick={async () => {
                    setShowMoreMenu(false);
                    try { await boardApi.reopenBoard(boardId); dispatch(setCurrentBoard({ ...currentBoard, closed: false })); }
                    catch (err) { alert(err.response?.data?.message || 'Failed to reopen board.'); }
                  }} className="w-full text-left px-4 py-2 text-sm text-indigo-600 hover:bg-indigo-50 flex items-center gap-2">
                    🔓 Reopen Board
                  </button>
                )}
                {isBoardOwner && (
                  <>
                    <div className="my-1 border-t border-gray-100" />
                    <button onClick={() => { setShowMoreMenu(false); setShowDeleteModal(true); }}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                      🗑️ Delete Board
                    </button>
                  </>
                )}
                {!isBoardOwner && !isWorkspaceAdmin && (
                  <p className="px-4 py-2 text-xs text-gray-400">No actions available.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Search Bar ── */}
      {showSearch && (
        <div style={{ background: '#1a2840', borderBottom: '1px solid #2e3f52', padding: '10px 24px' }}>
          <div style={{ maxWidth: 520, margin: '0 auto', position: 'relative' }}>
            <svg style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35"/></svg>
            <input autoFocus type="text" value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search cards by title..."
              style={{ width: '100%', paddingLeft: 36, paddingRight: 12, paddingTop: 8, paddingBottom: 8, border: '1.5px solid #2e4057', borderRadius: 9, fontSize: 13, color: '#e2e8f0', background: '#243447', outline: 'none', boxSizing: 'border-box' }}
              onFocus={e => e.target.style.borderColor = '#6366f1'}
              onBlur={e => e.target.style.borderColor = '#2e4057'}
            />
            {searchLoading && <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>Searching...</p>}
            {!searchLoading && searchQuery && searchResults.length === 0 && (
              <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>No cards found.</p>
            )}
            {searchResults.length > 0 && (
              <div style={{ position: 'absolute', top: '110%', left: 0, right: 0, background: '#fff', borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '1px solid #f0f0f7', zIndex: 30, maxHeight: 280, overflowY: 'auto' }}>
                {searchResults.map(card => (
                  <div key={card.cardId} onClick={() => { setSelectedCard(card); setShowSearch(false); setSearchQuery(''); setSearchResults([]); }}
                    style={{ padding: '10px 16px', cursor: 'pointer', borderBottom: '1px solid #f7f7f7', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'background 0.1s' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#f5f7ff'}
                    onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600, color: '#1e1b4b', margin: 0 }}>{card.title}</p>
                      {card.dueDate && <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>Due {card.dueDate.split('T')[0]}</p>}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {card.priority && <span style={{ fontSize: 11, background: '#eef2ff', color: '#6366f1', padding: '2px 8px', borderRadius: 20, fontWeight: 600 }}>{card.priority}</span>}
                      {card.status && <span style={{ fontSize: 11, background: '#f3f4f6', color: '#6b7280', padding: '2px 8px', borderRadius: 20 }}>{card.status.replace('_', ' ')}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Kanban Board ── */}
      <div className="flex-1 overflow-x-auto" style={{ padding: '20px 24px', background: 'transparent' }}>
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="board" direction="horizontal" type="list">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="flex gap-3 items-start"
                style={{ minWidth: 'max-content' }}
              >
                {lists.map((list, index) => (
                  <ListColumn
                    key={list.listId}
                    list={list}
                    index={index}
                    onCardClick={setSelectedCard}
                    onCardAdd={handleCardAdd}
                    onArchive={(listId) => dispatch(removeList(listId))}
                    onRename={(updatedList) => dispatch(updateList(updatedList))}
                    onMove={(listId) => {
                      dispatch(removeList(listId));
                      loadBoard();
                    }}
                    currentBoardId={boardId}
                    workspaceId={currentBoard?.workspaceId}
                    isBoardOwner={isBoardOwner}
                    onListRefresh={refreshList}   // ← add this
                  />
                ))}
                {provided.placeholder}
                <AddListForm boardId={parseInt(boardId)} onAdd={handleListAdd} />
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>

      {/* Edit Board Modal */}
      {showEditModal && currentBoard && (
        <EditBoardModal
          board={currentBoard}
          onClose={() => setShowEditModal(false)}
          onUpdate={(updated) => { dispatch(setCurrentBoard(updated)); }}
        />
      )}

      {/* Delete Board Modal */}
      {showDeleteModal && currentBoard && (
        <DeleteBoardModal
          board={currentBoard}
          onClose={() => setShowDeleteModal(false)}
          onDelete={async () => {
            await boardApi.deleteBoard(boardId);
            navigate(`/workspace/${currentBoard.workspaceId}`);
          }}
        />
      )}

      {/* Analytics Modal */}
      {showAnalyticsModal && (
        <BoardAnalyticsModal boardId={boardId} onClose={() => setShowAnalyticsModal(false)} />
      )}

      {/* Board Members Modal */}
      {showMembersModal && (
        <BoardMembersModal
          boardId={boardId}
          currentUserId={userId}
          isBoardOwner={isBoardOwner}
          onClose={() => setShowMembersModal(false)}
        />
      )}

      {/* Archived Lists Modal */}
      {showArchivedListsModal && (
        <ArchivedListsModal
          boardId={boardId}
          onClose={() => setShowArchivedListsModal(false)}
          onUnarchive={loadBoard}
        />
      )}

      {/* Archived Cards Modal */}
      {showArchivedCardsModal && (
        <ArchivedCardsModal
          boardId={boardId}
          currentUserId={userId}
          onClose={() => setShowArchivedCardsModal(false)}
          onUnarchive={loadBoard}
        />
      )}

      {selectedCard && (
        <CardDetailModal
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
          onUpdate={() => loadBoard()}
        />
      )}
    </div>
  );
};

export default BoardPage;