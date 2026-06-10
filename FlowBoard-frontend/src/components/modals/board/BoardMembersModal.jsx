import { useState, useEffect, useCallback } from 'react';
import { boardApi } from '../../../api/boardApi';
import { formatDate } from '../../../utils/dateUtils';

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
      const { authApi } = await import('../../../api/authApi');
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
      const { authApi } = await import('../../../api/authApi');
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

export default BoardMembersModal;