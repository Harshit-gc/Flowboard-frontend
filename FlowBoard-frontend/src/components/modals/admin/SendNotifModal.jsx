import { useState } from 'react';
import { NOTIFICATION_TYPE, TYPE_META } from '../../../utils/constants';

const SendNotifModal = ({ onClose, onSend, loading, users = [] }) => {
  const [form, setForm] = useState({ title: '', message: '', type: 'MENTION' });
  const [audienceMode, setAudienceMode] = useState('all'); // 'all' | 'single'
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const filteredUsers = users.filter(u =>
    u.fullName?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );
  const selectedUser = users.find(u => u.userId === selectedUserId);

  const canSend = form.title.trim() && form.message.trim() &&
    (audienceMode === 'all' || (audienceMode === 'single' && selectedUserId));

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 8px 40px rgba(0,0,0,0.15)', width: '100%', maxWidth: 480, padding: '28px' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <span style={{ fontWeight: 800, fontSize: 17, color: '#1e1b4b' }}>Send Notification</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 18 }}>✕</button>
        </div>

        {/* Audience toggle */}
        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Audience</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { key: 'all',    label: '👥 All Users' },
              { key: 'single', label: '👤 Specific User' },
            ].map(opt => (
              <button key={opt.key} onClick={() => { setAudienceMode(opt.key); setSelectedUserId(''); setUserSearch(''); }}
                style={{
                  flex: 1, padding: '9px 12px', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer',
                  border: audienceMode === opt.key ? '2px solid #6366f1' : '1.5px solid #e5e7eb',
                  background: audienceMode === opt.key ? '#eef2ff' : '#fafafa',
                  color: audienceMode === opt.key ? '#6366f1' : '#6b7280',
                  transition: 'all 0.15s',
                }}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* User picker — only when single mode */}
        {audienceMode === 'single' && (
          <div style={{ marginBottom: 18, position: 'relative' }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Select User</label>

            {/* Trigger / selected display */}
            <button
              onClick={() => setDropdownOpen(o => !o)}
              style={{
                width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9,
                fontSize: 13, textAlign: 'left', background: '#fafafa', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                color: selectedUser ? '#1e1b4b' : '#9ca3af', boxSizing: 'border-box',
              }}>
              {selectedUser ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 11 }}>
                    {selectedUser.fullName?.charAt(0)?.toUpperCase()}
                  </span>
                  <span style={{ fontWeight: 600 }}>{selectedUser.fullName}</span>
                  <span style={{ color: '#9ca3af', fontSize: 12 }}>{selectedUser.email}</span>
                </span>
              ) : 'Search and select a user...'}
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
                style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}>
                <path strokeLinecap="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>

            {/* Dropdown */}
            {dropdownOpen && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 60, background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', marginTop: 4, overflow: 'hidden' }}>
                {/* Search inside dropdown */}
                <div style={{ padding: '8px 10px', borderBottom: '1px solid #f0f0f7' }}>
                  <input
                    autoFocus
                    value={userSearch}
                    onChange={e => setUserSearch(e.target.value)}
                    placeholder="Search by name or email..."
                    style={{ width: '100%', padding: '7px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 12, outline: 'none', boxSizing: 'border-box', color: '#374151' }}
                    onFocus={e => e.target.style.borderColor = '#6366f1'}
                    onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                  />
                </div>
                {/* User list */}
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {filteredUsers.length === 0 ? (
                    <div style={{ padding: '16px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>No users found</div>
                  ) : filteredUsers.map(u => (
                    <button key={u.userId}
                      onClick={() => { setSelectedUserId(u.userId); setDropdownOpen(false); setUserSearch(''); }}
                      style={{
                        width: '100%', textAlign: 'left', padding: '10px 14px', border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 10,
                        background: selectedUserId === u.userId ? '#eef2ff' : '#fff',
                        borderBottom: '1px solid #f7f7f7',
                      }}
                      onMouseEnter={e => { if (selectedUserId !== u.userId) e.currentTarget.style.background = '#f9fafb'; }}
                      onMouseLeave={e => { if (selectedUserId !== u.userId) e.currentTarget.style.background = '#fff'; }}>
                      <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                        {u.fullName?.charAt(0)?.toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#1e1b4b' }}>{u.fullName}</div>
                        <div style={{ fontSize: 11, color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</div>
                      </div>
                      {selectedUserId === u.userId && (
                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#6366f1" strokeWidth="3" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                          <path strokeLinecap="round" d="M5 13l4 4L19 7"/>
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notification Type */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
            Notification Type
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {Object.values(NOTIFICATION_TYPE).map(type => {
              const meta = TYPE_META[type];
              const active = form.type === type;
              return (
                <button
                  key={type}
                  onClick={() => setForm({ ...form, type })}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 5,
                    padding: '6px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    border: active ? 'none' : `1.5px solid ${meta.border}`,
                    background: active ? meta.color : meta.bg,
                    color: active ? '#fff' : meta.color,
                    transition: 'all 0.15s',
                  }}>
                  <span>{meta.emoji}</span>
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Title</label>
          <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Maintenance Announcement"
            style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#1e1b4b', outline: 'none', background: '#fafafa', boxSizing: 'border-box' }}
            onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
            onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'} />
        </div>

        {/* Message */}
        <div style={{ marginBottom: 22 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Message</label>
          <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })}
            placeholder="e.g. We will have scheduled maintenance on Sunday 12 AM."
            rows={3}
            style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#1e1b4b', outline: 'none', background: '#fafafa', boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }}
            onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
            onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'} />
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onClose}
            style={{ flex: 1, padding: '11px', border: '1.5px solid #e5e7eb', borderRadius: 9, background: '#fff', color: '#374151', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
            Cancel
          </button>
          <button onClick={() => onSend({ ...form, audienceMode, selectedUserId })}
            disabled={loading || !canSend}
            style={{ flex: 1, padding: '11px', border: 'none', borderRadius: 9, background: '#6366f1', color: '#fff', fontWeight: 700, fontSize: 14, cursor: loading || !canSend ? 'not-allowed' : 'pointer', opacity: loading || !canSend ? 0.6 : 1 }}>
            {loading ? 'Sending...' : audienceMode === 'all' ? 'Send to All' : `Send to ${selectedUser?.fullName?.split(' ')[0] || 'User'}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SendNotifModal;