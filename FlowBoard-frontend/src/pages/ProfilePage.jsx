import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import TopBar from '../components/layout/TopBar';
import Sidebar from '../components/layout/Sidebar';
import { authApi } from '../api/authApi';
import { useAuth } from '../hooks/useAuth';
import { useNotifications, useNotificationHandlers } from '../hooks/useNotifications';
import { logout } from '../store/authSlice';
import { notificationApi } from '../api/notificationApi';
import { setNotifications } from '../store/notificationSlice';
import { timeAgo } from '../utils/dateUtils';
import { SECURITY_QUESTIONS } from '../utils/constants';

// ─── Deactivate Modal ────────────────────────────────────────────────────────
const DeactivateModal = ({ onClose, onConfirm, loading }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    if (!password.trim()) { setError('Please enter your password.'); return; }
    onConfirm(password);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-red-600">Deactivate Account</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          ⚠️ This will deactivate your account. You will be logged out and won't be able to log in until an admin reactivates your account.
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Enter your password to confirm</label>
          <input type="password" value={password}
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleConfirm(); }}
            autoComplete="current-password"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-300"
            placeholder="Enter your password" />
          {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose}
            className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">Cancel</button>
          <button type="button" onClick={handleConfirm} disabled={loading}
            className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition">
            {loading ? 'Deactivating...' : 'Deactivate Account'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main ProfilePage ─────────────────────────────────────────────────────────
const ProfilePage = () => {
  const { userId, role, email } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { notifications, unreadCount } = useSelector(s => s.notifications);

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ fullName: '', username: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');
  const [loading, setLoading] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [securityForm, setSecurityForm] = useState({
    securityQuestion: '',
    securityAnswer: '',
  });
  const [securityLoading, setSecurityLoading] = useState(false);
  const { isAdmin } = useAuth();

  const { showNotif, deletingNotif, clearingRead, handleBell, handleMarkRead, handleMarkAll, handleDeleteNotif, handleClearRead, notifRef } = useNotificationHandlers();

  useNotifications();

  useEffect(() => {
    authApi.getProfile(userId).then(res => {
      setProfile(res.data);
      setForm({ fullName: res.data.fullName, username: res.data.username });
      setSecurityForm({
        securityQuestion: res.data.securityQuestion || '',
        securityAnswer: '',
      });
    }).catch(() => {});
  }, [userId]);

  const showMessage = (text, type = 'success') => {
    setMsg(text); setMsgType(type);
    setTimeout(() => setMsg(''), 4000);
  };

  const handleUpdate = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await authApi.updateProfile(userId, form);
      showMessage('Profile updated successfully!', 'success');
    } catch (err) {
      showMessage(err.response?.data?.message || 'Update failed', 'error');
    } finally { setLoading(false); }
  };

  const handlePassword = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await authApi.changePassword(userId, pwForm);
      showMessage('Password changed successfully!', 'success');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      showMessage(err.response?.data?.message || 'Password change failed', 'error');
    } finally { setLoading(false); }
  };

  const handleSecuritySave = async (e) => {
    e.preventDefault();
    if (!securityForm.securityQuestion) {
      showMessage('Please select a security question.', 'error'); return;
    }
    if (!securityForm.securityAnswer.trim()) {
      showMessage('Please enter your security answer.', 'error'); return;
    }
    setSecurityLoading(true);
    try {
      await authApi.updateProfile(userId, {
        securityQuestion: securityForm.securityQuestion,
        securityAnswer: securityForm.securityAnswer.trim().toLowerCase(),
      });
      showMessage('Security question saved successfully!', 'success');
      setSecurityForm(prev => ({ ...prev, securityAnswer: '' }));
    } catch (err) {
      showMessage(err.response?.data?.message || 'Failed to save security question.', 'error');
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleDeactivate = async (password) => {
    setDeactivateLoading(true);
    try {
      await authApi.deactivateAccount(userId, { password });
      dispatch(logout());
      navigate('/');
    } catch (err) {
      showMessage(err.response?.data?.message || 'Deactivation failed. Check your password.', 'error');
      setShowDeactivateModal(false);
    } finally { setDeactivateLoading(false); }
  };

  const handleLogout = () => { dispatch(logout()); localStorage.clear(); navigate('/'); };

  const avatarLetter = profile?.fullName?.charAt(0)?.toUpperCase() || email?.charAt(0)?.toUpperCase() || '?';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f7f8fd', fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} unreadCount={unreadCount} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar email={email} unreadCount={unreadCount} notifications={notifications}
          onBellClick={handleBell} showNotif={showNotif}
          onMarkRead={handleMarkRead} onMarkAll={handleMarkAll}
          onDeleteNotif={handleDeleteNotif} onLogout={handleLogout}
          deletingNotif={deletingNotif} clearingRead={clearingRead} onClearRead={handleClearRead} notifRef={notifRef} />

        <main style={{ flex: 1, padding: '36px 40px', overflowY: 'auto', maxWidth: 700, width: '100%' }}>

          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#1e1b4b', marginBottom: 28, margin: '0 0 28px' }}>Profile</h1>

          {/* Toast message */}
          {msg && (
            <div style={{
              marginBottom: 20, padding: '12px 16px', borderRadius: 10, fontSize: 13, fontWeight: 500,
              background: msgType === 'success' ? '#f0fdf4' : '#fef2f2',
              border: `1px solid ${msgType === 'success' ? '#bbf7d0' : '#fecaca'}`,
              color: msgType === 'success' ? '#16a34a' : '#dc2626',
            }}>
              {msgType === 'success' ? '✅' : '⚠️'} {msg}
            </div>
          )}

          {/* ── Avatar + Profile Info Card ── */}
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #f0f0f7', padding: '28px', marginBottom: 20 }}>

            {/* Avatar row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid #f0f0f7' }}>
              <div style={{ position: 'relative' }}>
                <div style={{
                  width: 80, height: 80, borderRadius: '50%',
                  background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 800, fontSize: 32,
                  boxShadow: '0 4px 16px rgba(99,102,241,0.3)',
                }}>
                  {avatarLetter}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, padding: '4px 12px', borderRadius: 20, background: '#eef2ff', color: '#6366f1', fontWeight: 700 }}>
                    {profile?.role || role}
                  </span>
                </div>
                <div style={{ marginTop: 10, fontSize: 13, color: '#6b7280' }}>
                  <span style={{ fontWeight: 600, color: '#1e1b4b' }}>{profile?.fullName}</span>
                  <span style={{ margin: '0 8px', color: '#d1d5db' }}>·</span>
                  <span>{profile?.email}</span>
                </div>
              </div>
            </div>

            {/* Change form label */}
            <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.08em', marginBottom: 16 }}>CHANGE DETAILS</div>

            {/* Profile form */}
            <form onSubmit={handleUpdate}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Full Name</label>
                  <input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box', background: '#fafafa' }}
                    onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
                    onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
                    placeholder="John Doe" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Username</label>
                  <input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box', background: '#fafafa' }}
                    onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
                    onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
                    placeholder="johndoe" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email</label>
                  <input value={profile?.email || ''} disabled
                    style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #f0f0f7', borderRadius: 9, fontSize: 13, color: '#9ca3af', background: '#f7f8fd', cursor: 'not-allowed', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Current Password</label>
                  <input type="password" value={pwForm.currentPassword}
                    onChange={e => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box', background: '#fafafa' }}
                    onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
                    onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
                    placeholder="••••••••••" />
                </div>
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>New Password</label>
                <input type="password" value={pwForm.newPassword}
                  onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box', background: '#fafafa' }}
                  onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
                  onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
                  placeholder="••••••••••" />
              </div>

              {/* Save Changes button */}
              <button type="button" disabled={loading}
                onClick={async (e) => {
                  // Save profile + password together if both filled, else individually
                  setLoading(true);
                  try {
                    await authApi.updateProfile(userId, form);
                    if (pwForm.currentPassword && pwForm.newPassword) {
                      await authApi.changePassword(userId, pwForm);
                      setPwForm({ currentPassword: '', newPassword: '' });
                    }
                    showMessage('Changes saved successfully!', 'success');
                  } catch (err) {
                    showMessage(err.response?.data?.message || 'Save failed', 'error');
                  } finally { setLoading(false); }
                }}
                style={{
                  width: '100%', padding: '13px', borderRadius: 10,
                  background: loading ? '#a5b4fc' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  color: '#fff', border: 'none', fontWeight: 700, fontSize: 15,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 14px rgba(99,102,241,0.35)',
                  transition: 'opacity 0.15s',
                }}>
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          {/* ── Security Question ── */}
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #f0f0f7', padding: '28px', marginBottom: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', letterSpacing: '0.08em', marginBottom: 16 }}>
              SECURITY QUESTION
            </div>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20, marginTop: 0, lineHeight: 1.6 }}>
              Set a security question and answer. This is used to verify your identity if you forget your password.
            </p>

            {/* Show current question if set */}
            {profile?.securityQuestion && (
              <div style={{ marginBottom: 16, padding: '10px 14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 9, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14 }}>✅</span>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#16a34a', marginBottom: 2 }}>Security question is set</div>
                  <div style={{ fontSize: 12, color: '#374151' }}>{profile.securityQuestion}</div>
                </div>
              </div>
            )}

            <form onSubmit={handleSecuritySave}>
              {/* Select question */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  {profile?.securityQuestion ? 'Change Security Question' : 'Select a Security Question'}
                </label>
                <select
                  value={securityForm.securityQuestion}
                  onChange={e => setSecurityForm({ ...securityForm, securityQuestion: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: securityForm.securityQuestion ? '#1e1b4b' : '#9ca3af', outline: 'none', background: '#fafafa', boxSizing: 'border-box', cursor: 'pointer' }}
                  onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
                  onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}>
                  <option value="">— Select a question —</option>
                  {SECURITY_QUESTIONS.map(q => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </div>
                
              {/* Answer */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Your Answer
                  <span style={{ fontSize: 11, fontWeight: 400, color: '#9ca3af', marginLeft: 6 }}>(case-insensitive)</span>
                </label>
                <input
                  value={securityForm.securityAnswer}
                  onChange={e => setSecurityForm({ ...securityForm, securityAnswer: e.target.value })}
                  placeholder="Enter your answer"
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#1e1b4b', outline: 'none', background: '#fafafa', boxSizing: 'border-box' }}
                  onFocus={e => e.currentTarget.style.borderColor = '#6366f1'}
                  onBlur={e => e.currentTarget.style.borderColor = '#e5e7eb'}
                />
              </div>
                
              <button type="submit" disabled={securityLoading}
                style={{ padding: '10px 24px', border: 'none', borderRadius: 9, background: '#6366f1', color: '#fff', fontWeight: 700, fontSize: 13, cursor: securityLoading ? 'not-allowed' : 'pointer', opacity: securityLoading ? 0.7 : 1 }}>
                {securityLoading ? 'Saving...' : profile?.securityQuestion ? 'Update Security Question' : 'Save Security Question'}
              </button>
            </form>
          </div>        

          {/* ── Deactivate Account ── */}
          {(role === 'MEMBER' || role === 'BOARD_OWNER') && (
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #fee2e2', padding: '24px 28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#1e1b4b', marginBottom: 4 }}>Deactivate Account</div>
                  <div style={{ fontSize: 13, color: '#9ca3af' }}>Once deactivated, you'll need an admin to reactivate your account.</div>
                </div>
                <button type="button" onClick={() => setShowDeactivateModal(true)}
                  style={{ padding: '9px 20px', background: '#fff', border: '1.5px solid #fca5a5', borderRadius: 9, color: '#ef4444', fontWeight: 700, fontSize: 13, cursor: 'pointer', transition: 'background 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#fff'; }}>
                  Deactivate Account
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {showDeactivateModal && (
        <DeactivateModal onClose={() => setShowDeactivateModal(false)} onConfirm={handleDeactivate} loading={deactivateLoading} />
      )}
    </div>
  );
};

export default ProfilePage;