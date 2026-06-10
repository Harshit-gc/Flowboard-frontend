import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import TopBar from '../components/layout/TopBar';
import Sidebar from '../components/layout/Sidebar';
import { workspaceApi } from '../api/workspaceApi';
import { authApi } from '../api/authApi';
import { setWorkspaces, addWorkspace, removeWorkspace } from '../store/workspaceSlice';
import { useNotifications, useNotificationHandlers } from '../hooks/useNotifications';
import { useAuth } from '../hooks/useAuth';
import { boardApi } from '../api/boardApi';
import { cardApi } from '../api/cardApi';
import { notificationApi } from '../api/notificationApi';
import { setNotifications } from '../store/notificationSlice';
import { timeAgo, formatWeekdayDate } from '../utils/dateUtils';
import { PRIORITY_COLORS, STATUS_COLORS } from '../utils/constants';

// ─── Colors & Helpers ──────────────────────────────────────────────────────────
const WS_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#0ea5e9', '#f97316', '#14b8a6'];
const wsColor = (id) => WS_COLORS[(id || 0) % WS_COLORS.length];
const BOARD_ACCENT = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#0ea5e9', '#f97316', '#14b8a6'];
const boardAccent = (i) => BOARD_ACCENT[i % BOARD_ACCENT.length];

const STATUS_LABELS = {
  TO_DO: 'To Do', IN_PROGRESS: 'In Progress', IN_REVIEW: 'Review', DONE: 'Done',
};

const DOT_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#0ea5e9', '#f97316', '#14b8a6'];

// ─── SVG Icon Set ──────────────────────────────────────────────────────────────
const Ic = {
  Dashboard: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  Workspaces: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="5" r="2" /><circle cx="5" cy="19" r="2" /><circle cx="19" cy="19" r="2" /><path strokeLinecap="round" d="M12 7v4M12 11l-5 6M12 11l5 6" /></svg>,
  Boards: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path strokeLinecap="round" d="M3 9h18M9 21V9" /></svg>,
  Cards: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2" /><path strokeLinecap="round" d="M3 10h18M8 3v4M16 3v4" /></svg>,
  Notif: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>,
  Profile: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path strokeLinecap="round" d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>,
  Admin: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197" /></svg>,
  ChevronLeft: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" /></svg>,
  ChevronRight: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" /></svg>,
  Search: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>,
  Dots: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" /></svg>,
  Lock: () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="10" rx="2" /><path strokeLinecap="round" d="M8 11V7a4 4 0 018 0v4" /></svg>,
  Globe: () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>,
  CardSm: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2" /><path strokeLinecap="round" d="M3 10h18" /></svg>,
  Checkbox: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="3" /></svg>,
  Plus: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>,
  Collapse: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M11 19l-7-7 7-7M19 19l-7-7 7-7" /></svg>,
  CalChevL: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" d="M15 18l-6-6 6-6" /></svg>,
  CalChevR: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" d="M9 18l6-6-6-6" /></svg>,
};

// ─── Modals ────────────────────────────────────────────────────────────────────
const Overlay = ({ children }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16 }}>
    {children}
  </div>
);

const CreateWorkspaceModal = ({ onClose, onCreate }) => {
  const [form, setForm] = useState({ name: '', description: '', visibility: 'PRIVATE' });
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const res = await workspaceApi.create(form); onCreate(res.data); onClose(); }
    catch (err) { alert(err.response?.data?.message || 'Failed to create workspace'); }
    finally { setLoading(false); }
  };
  return (
    <Overlay>
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', width: '100%', maxWidth: 440, padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: '#111827', margin: 0 }}>Create Workspace</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 20, lineHeight: 1 }}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          {[{ label: 'Name', key: 'name', type: 'input', placeholder: 'Enter workspace name', required: true },
          { label: 'Description', key: 'description', type: 'textarea', placeholder: 'Optional description' }].map(f => (
            <div key={f.key} style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>{f.label}</label>
              {f.type === 'textarea'
                ? <textarea value={form[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', resize: 'none', boxSizing: 'border-box', color: '#111827', fontFamily: 'inherit' }} placeholder={f.placeholder} rows={3} />
                : <input value={form[f.key]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box', color: '#111827' }} placeholder={f.placeholder} required={f.required} />}
            </div>
          ))}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Visibility</label>
            <select value={form.visibility} onChange={e => setForm({ ...form, visibility: e.target.value })} style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', color: '#111827' }}>
              <option value="PRIVATE">Private — Only invited members</option>
              <option value="PUBLIC">Public</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, padding: '11px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#6b7280', cursor: 'pointer', background: '#fff' }}>Cancel</button>
            <button type="submit" disabled={loading} style={{ flex: 1, padding: '11px', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#fff', cursor: 'pointer', background: '#6366f1', opacity: loading ? 0.7 : 1 }}>{loading ? 'Creating...' : 'Create Workspace'}</button>
          </div>
        </form>
      </div>
    </Overlay>
  );
};

const DeleteWorkspaceModal = ({ workspace, onClose, onDelete }) => {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isConfirmed = confirmText === workspace.name;
  const handleDelete = async () => {
    if (!isConfirmed) return; setLoading(true); setError('');
    try { await onDelete(); } catch (err) { setError(err.response?.data?.message || 'Failed.'); setLoading(false); }
  };
  return (
    <Overlay>
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', width: '100%', maxWidth: 440, padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: '#dc2626', margin: 0 }}>Delete Workspace</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 20 }}>✕</button>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: 13, color: '#dc2626' }}>
          ⚠️ This action is permanent. All boards, lists, and cards will be deleted.
        </div>
        {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#dc2626' }}>{error}</div>}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Type <strong>{workspace.name}</strong> to confirm</label>
          <input value={confirmText} onChange={e => setConfirmText(e.target.value)} style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' }} placeholder={workspace.name} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: '11px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#6b7280', cursor: 'pointer', background: '#fff' }}>Cancel</button>
          <button onClick={handleDelete} disabled={!isConfirmed || loading} style={{ flex: 1, padding: '11px', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#fff', cursor: isConfirmed ? 'pointer' : 'not-allowed', background: '#dc2626', opacity: (!isConfirmed || loading) ? 0.5 : 1 }}>{loading ? 'Deleting...' : 'Delete'}</button>
        </div>
      </div>
    </Overlay>
  );
};

// ─── Board Analytics Modal ────────────────────────────────────────────────────
const BoardAnalyticsModal = ({ boardId, onClose }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const res = await boardApi.getAnalytics(boardId);
        setAnalytics(res.data);
      } catch {
        setError('Failed to load analytics.');
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, [boardId]);

  return (
    <Overlay>
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', width: '100%', maxWidth: 440, padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: '#111827', margin: 0 }}>Board Analytics</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 20 }}>✕</button>
        </div>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} style={{ height: 52, background: '#f3f4f6', borderRadius: 10 }} />
            ))}
          </div>
        ) : error ? (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 14px', fontSize: 13, color: '#dc2626' }}>⚠️ {error}</div>
        ) : analytics ? (
          <>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
              Overview for <strong style={{ color: '#111827' }}>{analytics.boardName}</strong>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { icon: '📋', label: 'Total Cards', value: analytics.totalCards ?? '—', bg: '#eef2ff', color: '#6366f1' },
                { icon: '📁', label: 'Total Lists', value: analytics.totalLists ?? '—', bg: '#f5f3ff', color: '#7c3aed' },
                { icon: '👥', label: 'Total Members', value: analytics.totalMembers ?? '—', bg: '#f0fdfa', color: '#0d9488' },
                { icon: '🔒', label: 'Board Status', value: analytics.closed ? 'Closed' : 'Open', bg: analytics.closed ? '#fef2f2' : '#f0fdf4', color: analytics.closed ? '#dc2626' : '#16a34a' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: item.bg, borderRadius: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{item.icon}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{item.label}</span>
                  </div>
                  <span style={{ fontSize: 16, fontWeight: 800, color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </>
        ) : null}
        <button onClick={onClose} style={{ width: '100%', marginTop: 20, padding: '11px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#6b7280', cursor: 'pointer', background: '#fff' }}>Close</button>
      </div>
    </Overlay>
  );
};

// ─── Delete Board Modal ───────────────────────────────────────────────────────
const DeleteBoardModal = ({ board, onClose, onDelete }) => {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isConfirmed = confirmText === board.name;

  const handleDelete = async () => {
    if (!isConfirmed) return;
    setLoading(true); setError('');
    try { await onDelete(); }
    catch (err) { setError(err.response?.data?.message || 'Failed to delete.'); setLoading(false); }
  };

  return (
    <Overlay>
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', width: '100%', maxWidth: 440, padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: '#dc2626', margin: 0 }}>Delete Board</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 20 }}>✕</button>
        </div>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: 13, color: '#dc2626' }}>
          ⚠️ This action is permanent. All lists and cards will be deleted.
        </div>
        {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#dc2626' }}>{error}</div>}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
            Type <strong>{board.name}</strong> to confirm
          </label>
          <input value={confirmText} onChange={e => setConfirmText(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
            placeholder={board.name} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{ flex: 1, padding: '11px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#6b7280', cursor: 'pointer', background: '#fff' }}>Cancel</button>
          <button onClick={handleDelete} disabled={!isConfirmed || loading}
            style={{ flex: 1, padding: '11px', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#fff', cursor: isConfirmed ? 'pointer' : 'not-allowed', background: '#dc2626', opacity: (!isConfirmed || loading) ? 0.5 : 1 }}>
            {loading ? 'Deleting...' : 'Delete Board'}
          </button>
        </div>
      </div>
    </Overlay>
  );
};

// ─── Calendar Panel ────────────────────────────────────────────────────────────
const CalendarPanel = ({ assignedCards }) => {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(null);       // 'YYYY-MM-DD' or null

  // Build a map: 'YYYY-MM-DD' → [card, ...]
  const dueDateMap = {};
  assignedCards.forEach(card => {
    if (!card.dueDate) return;
    const key = card.dueDate.split('T')[0];
    if (!dueDateMap[key]) dueDateMap[key] = [];
    dueDateMap[key].push(card);
  });

  const hasDue = (dateKey) => !!dueDateMap[dateKey];

  // Calendar grid helpers
  const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  // Shift so Mon=0 … Sun=6
  const startOffset = (firstDay + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
    setSelectedDate(null);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
    setSelectedDate(null);
  };
  const goToday = () => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); setSelectedDate(null); };

  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const makeKey = (day) => `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  // Selected date label
  const selLabel = selectedDate ? (() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return formatWeekdayDate(dt.toISOString());
  })() : null;

  // Cards for selected date
  const selCards = selectedDate ? (dueDateMap[selectedDate] || []) : [];

  // Collect all dot colors per day
  const dotsForDay = (dayKey) => {
    const cards = dueDateMap[dayKey] || [];
    return cards.slice(0, 3).map((c, i) => DOT_COLORS[i % DOT_COLORS.length]);
  };

  return (
    <aside style={{
      width: 280,
      flexShrink: 0,
      background: '#fff',
      borderLeft: '1px solid #f0f0f5',
      padding: '24px 18px',
      position: 'sticky',
      top: 64,
      height: 'calc(100vh - 64px)',
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
      gap: 0,
    }}>
      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Calendar</span>
      </div>

      {/* Month nav */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <button onClick={prevMonth} style={{ width: 28, height: 28, borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}><Ic.CalChevL /></button>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>{MONTH_NAMES[viewMonth]} {viewYear}</span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button onClick={nextMonth} style={{ width: 28, height: 28, borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}><Ic.CalChevR /></button>
          <button onClick={goToday} style={{ padding: '4px 9px', borderRadius: 7, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 11, fontWeight: 600, color: '#6366f1' }}>Today</button>
        </div>
      </div>

      {/* Day header row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: 4 }}>
        {DAY_NAMES.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, color: '#9ca3af', padding: '2px 0', letterSpacing: '0.03em' }}>{d}</div>
        ))}
      </div>

      {/* Day cells */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px 0', marginBottom: 18 }}>
        {/* Empty cells before month starts */}
        {Array.from({ length: startOffset }).map((_, i) => <div key={`e-${i}`} />)}
        {/* Day cells */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const key = makeKey(day);
          const isToday = key === todayKey;
          const isSelected = key === selectedDate;
          const dots = dotsForDay(key);
          return (
            <div key={key} onClick={() => setSelectedDate(isSelected ? null : key)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                height: 32, borderRadius: 8, cursor: hasDue(key) || isToday ? 'pointer' : 'default',
                background: isSelected ? '#6366f1' : isToday ? '#eef2ff' : 'transparent',
                transition: 'background 0.12s',
                position: 'relative',
              }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = '#f3f4f6'; }}
              onMouseLeave={e => { e.currentTarget.style.background = isSelected ? '#6366f1' : isToday ? '#eef2ff' : 'transparent'; }}
            >
              <span style={{ fontSize: 12, fontWeight: isToday || isSelected ? 700 : 400, color: isSelected ? '#fff' : isToday ? '#6366f1' : '#374151', lineHeight: 1 }}>{day}</span>
              {/* Dots */}
              {dots.length > 0 && (
                <div style={{ display: 'flex', gap: 2, marginTop: 2 }}>
                  {dots.map((c, di) => (
                    <div key={di} style={{ width: 4, height: 4, borderRadius: '50%', background: isSelected ? '#fff' : c }} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected date card list */}
      {selectedDate && (
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 10 }}>{selLabel}</div>
          {selCards.length === 0 ? (
            <div style={{ fontSize: 12, color: '#9ca3af', textAlign: 'center', padding: '12px 0' }}>No cards due this day</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {selCards.map((card, i) => (
                <div key={card.cardId} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', background: '#f9fafb', borderRadius: 9, border: '1px solid #f0f0f5' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: DOT_COLORS[i % DOT_COLORS.length], flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.title}</div>
                    {card.boardName && <div style={{ fontSize: 11, color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.boardName}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* View full calendar link */}
      {!selectedDate && (
        <div style={{ marginTop: 'auto', paddingTop: 12 }}>
          <button
            onClick={() => {
              const today = new Date();
              const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
              setSelectedDate(key);
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6366f1', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}>
            View today's cards <Ic.ChevronRight />
          </button>
        </div>
      )}
    </aside>
  );
};

// ─── Shared sub-components ─────────────────────────────────────────────────────
const SectionHeader = ({ title, onViewAll }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
    <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', margin: 0 }}>{title}</h2>
    {onViewAll && (
      <button onClick={onViewAll}
        style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', fontSize: 12.5, fontWeight: 500, padding: '3px 5px', borderRadius: 6 }}
        onMouseEnter={e => e.currentTarget.style.color = '#6366f1'}
        onMouseLeave={e => e.currentTarget.style.color = '#6b7280'}>
        View All <Ic.ChevronRight />
      </button>
    )}
  </div>
);

const WorkspaceCard = ({ workspace, onClick, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const color = wsColor(workspace.workspaceId);

  useEffect(() => {
    if (!showMenu) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  return (
    <div onClick={onClick}
      style={{ background: '#fff', border: '1px solid #f0f0f5', borderRadius: 14, padding: '16px 14px', cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s', position: 'relative', minWidth: 0 }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 18px rgba(99,102,241,0.1)'; e.currentTarget.style.borderColor = '#e0e7ff'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#f0f0f5'; }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ width: 42, height: 42, borderRadius: 11, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
            <circle cx="8" cy="8" r="2" /><circle cx="16" cy="8" r="2" /><circle cx="8" cy="16" r="2" /><circle cx="16" cy="16" r="2" />
          </svg>
        </div>
        {onDelete && (
          <div ref={menuRef} style={{ position: 'relative' }}>
            <button onClick={e => { e.stopPropagation(); setShowMenu(!showMenu); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '2px 4px', borderRadius: 6, display: 'flex' }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.color = '#374151'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#9ca3af'; }}>
              <Ic.Dots />
            </button>
            {showMenu && (
              <div style={{ position: 'absolute', right: 0, top: 28, background: '#fff', border: '1px solid #f0f0f5', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: 10, minWidth: 120, overflow: 'hidden' }}>
                <button onClick={e => { e.stopPropagation(); setShowMenu(false); onDelete(); }}
                  style={{ width: '100%', textAlign: 'left', padding: '9px 14px', background: 'none', border: 'none', fontSize: 13, color: '#ef4444', cursor: 'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}>Delete</button>
              </div>
            )}
          </div>
        )}
      </div>
      <div style={{ fontWeight: 700, fontSize: 14, color: '#111827', marginBottom: 6, wordBreak: 'break-word', lineHeight: 1.35 }}>{workspace.name}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: '#9ca3af' }}>
        {workspace.visibility === 'PUBLIC' ? <Ic.Globe /> : <Ic.Lock />}
        <span>{workspace.visibility === 'PUBLIC' ? 'Public' : 'Private'} · {workspace.memberCount || 0} members</span>
      </div>
    </div>
  );
};

const BoardCard = ({ board, index, onClick, onClose, onDelete, onAnalytics, isBoardOwner }) => {
  const color = boardAccent(index);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

  // Close menu on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    if (showMenu) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showMenu]);

  return (
    <div onClick={onClick}
      style={{ background: '#fff', border: '1px solid #f0f0f5', borderRadius: 14, padding: '16px 14px', cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s', position: 'relative', minWidth: 0 }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 18px rgba(99,102,241,0.1)'; e.currentTarget.style.borderColor = '#e0e7ff'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#f0f0f5'; }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ width: 42, height: 42, borderRadius: 11, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" /><path strokeLinecap="round" d="M3 9h18M9 21V9" />
          </svg>
        </div>

        {/* Three dots button + dropdown */}
        {isBoardOwner && (
          <div ref={menuRef} style={{ position: 'relative' }}>
            <button
              onClick={e => { e.stopPropagation(); setShowMenu(p => !p); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '2px 4px', borderRadius: 6, display: 'flex' }}
              onMouseEnter={e => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.color = '#374151'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#9ca3af'; }}>
              <Ic.Dots />
            </button>
            {showMenu && (
              <div style={{ position: 'absolute', right: 0, top: 28, background: '#fff', border: '1px solid #f0f0f5', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 20, minWidth: 160, overflow: 'hidden' }}>
                {/* View Analytics */}
                <button
                  onClick={e => { e.stopPropagation(); setShowMenu(false); onAnalytics(); }}
                  style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: 'none', border: 'none', fontSize: 13, color: '#374151', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                  📊 View Analytics
                </button>
                {/* Close/Reopen Board */}
                {!board.closed ? (
                  <button
                    onClick={e => { e.stopPropagation(); setShowMenu(false); onClose(); }}
                    style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: 'none', border: 'none', fontSize: 13, color: '#374151', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
                    onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                    📦 Close Board
                  </button>
                ) : (
                  <button
                    onClick={e => { e.stopPropagation(); setShowMenu(false); onClose(); }}
                    style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: 'none', border: 'none', fontSize: 13, color: '#6366f1', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
                    onMouseEnter={e => e.currentTarget.style.background = '#eef2ff'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                    🔓 Reopen Board
                  </button>
                )}
                <div style={{ borderTop: '1px solid #f0f0f5' }} />
                {/* Delete Board */}
                <button
                  onClick={e => { e.stopPropagation(); setShowMenu(false); onDelete(); }}
                  style={{ width: '100%', textAlign: 'left', padding: '10px 14px', background: 'none', border: 'none', fontSize: 13, color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                  🗑️ Delete Board
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{board.name}</div>
        {board.closed && (
          <span style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: 20, padding: '2px 7px', flexShrink: 0 }}>
            🔒 Closed
          </span>
        )}
      </div>
      {board.description && (
        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {board.description}
        </div>
      )}
      {board.workspaceName && (
        <div style={{ fontSize: 11.5, color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{board.workspaceName}</div>
      )}
    </div>
  );
};

const MyCardTile = ({ card, navigate }) => {
  const status = STATUS_COLORS[card.status] || { bg: '#f3f4f6', color: '#6b7280' };
  const statusLabel = STATUS_LABELS[card.status] || card.status;
  return (
    <div onClick={() => card.boardId && navigate(`/board/${card.boardId}`)}
      style={{ background: '#fff', border: '1px solid #f0f0f5', borderRadius: 13, padding: '14px 14px 12px', cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s', display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 18px rgba(99,102,241,0.09)'; e.currentTarget.style.borderColor = '#e0e7ff'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#f0f0f5'; }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13.5, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>{card.title}</div>
        {card.boardName && <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.boardName}</div>}
      </div>
      {card.status && (
        <div>
          <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: status.bg, color: status.color }}>
            {statusLabel}
          </span>
        </div>
      )}
    </div>
  );
};

// ─── Dashboard Overview Tab ────────────────────────────────────────────────────
const DashboardTab = ({ workspaces, myBoards, assignedCards, loading, boardsLoading, assignedCardsLoading, navigate, setShowModal, userId, role, setDeleteTarget, setActiveTab, setAnalyticsBoard, handleCloseBoard, setDeleteBoardTarget }) => {
  const statDefs = [
    {
      label: 'Workspaces', value: workspaces.length, color: '#6366f1', bg: '#eef2ff',
      Icon: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2"><circle cx="8" cy="8" r="2.5" /><circle cx="16" cy="8" r="2.5" /><circle cx="8" cy="16" r="2.5" /><circle cx="16" cy="16" r="2.5" /></svg>
    },
    {
      label: 'Boards', value: myBoards.length, color: '#10b981', bg: '#ecfdf5',
      Icon: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path strokeLinecap="round" d="M3 9h18M9 21V9" /></svg>
    },
    {
      label: 'Cards', value: assignedCards.length, color: '#f59e0b', bg: '#fffbeb',
      Icon: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2" /><path strokeLinecap="round" d="M3 10h18" /></svg>
    },
  ];

  const COLS5 = 'repeat(5, 1fr)';

  return (
    <div>
      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 32 }}>
        {statDefs.map(s => (
          <div key={s.label} style={{ background: '#fff', border: '1px solid #f0f0f5', borderRadius: 14, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 50, height: 50, borderRadius: 13, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><s.Icon /></div>
            <div>
              <div style={{ fontSize: 30, fontWeight: 800, color: '#111827', lineHeight: 1.1 }}>{s.value}</div>
              <div style={{ fontSize: 12.5, color: '#9ca3af', marginTop: 3 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* My Workspaces */}
      <div style={{ marginBottom: 30 }}>
        <SectionHeader title="My Workspaces" onViewAll={() => setActiveTab('workspaces')} />
        {loading
          ? <div style={{ display: 'grid', gridTemplateColumns: COLS5, gap: 12 }}>{[1, 2, 3, 4, 5].map(i => <div key={i} style={{ height: 120, background: '#f3f4f6', borderRadius: 14 }} />)}</div>
          : workspaces.length === 0
            ? <div style={{ textAlign: 'center', padding: '36px 0', color: '#9ca3af', fontSize: 13 }}>No workspaces yet</div>
            : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
              {workspaces.slice(0, 5).map(ws => (
                <WorkspaceCard key={ws.workspaceId} workspace={ws}
                  onClick={() => navigate(`/workspace/${ws.workspaceId}`)}
                  onDelete={(ws.ownerId === userId || role === 'PLATFORM_ADMIN') ? () => setDeleteTarget(ws) : null} />
              ))}
            </div>
        }
      </div>

      {/* My Boards */}
      <div style={{ marginBottom: 30 }}>
        <SectionHeader title="My Boards" onViewAll={() => setActiveTab('boards')} />
        {boardsLoading
          ? <div style={{ display: 'grid', gridTemplateColumns: COLS5, gap: 12 }}>{[1, 2, 3, 4, 5].map(i => <div key={i} style={{ height: 120, background: '#f3f4f6', borderRadius: 14 }} />)}</div>
          : myBoards.length === 0
            ? <div style={{ textAlign: 'center', padding: '36px 0', color: '#9ca3af', fontSize: 13 }}>No boards yet</div>
            : <div style={{ display: 'grid', gridTemplateColumns: COLS5, gap: 12 }}>
              {myBoards.slice(0, 5).map((b, i) => {
                const ws = workspaces.find(w => w.workspaceId === b.workspaceId);
                const enriched = { ...b, workspaceName: b.workspaceName || ws?.name || '' };
                return (
                  <BoardCard
                    key={b.boardId}
                    board={enriched}
                    index={i}
                    onClick={() => navigate(`/board/${b.boardId}`)}
                    isBoardOwner={b.createdById === userId || role === 'PLATFORM_ADMIN'}
                    onAnalytics={() => setAnalyticsBoard(b)}
                    onClose={() => handleCloseBoard(b)}
                    onDelete={() => setDeleteBoardTarget(b)}
                  />
                );
              })}
            </div>
        }
      </div>

      {/* My Cards */}
      <div>
        <SectionHeader title="My Cards" onViewAll={() => setActiveTab('my-cards')} />
        {assignedCardsLoading
          ? <div style={{ display: 'grid', gridTemplateColumns: COLS5, gap: 12 }}>{[1, 2, 3, 4, 5].map(i => <div key={i} style={{ height: 90, background: '#f3f4f6', borderRadius: 13 }} />)}</div>
          : assignedCards.length === 0
            ? <div style={{ textAlign: 'center', padding: '36px 0', color: '#9ca3af', fontSize: 13 }}>No cards assigned to you</div>
            : <div style={{ display: 'grid', gridTemplateColumns: COLS5, gap: 12 }}>
              {assignedCards.slice(0, 5).map(card => (
                <MyCardTile key={card.cardId} card={card} navigate={navigate} />
              ))}
            </div>
        }
      </div>
    </div>
  );
};

// ─── Workspaces Tab ────────────────────────────────────────────────────────────
const WorkspacesTab = ({ workspaces, loading, filterLoading, navigate, setShowModal, userId, role, setDeleteTarget, filter, setFilter, filteredWorkspaces, workspaceSearch, setWorkspaceSearch }) => {
  const base = filter === 'all' ? workspaces : filteredWorkspaces;
  const displayed = base.filter(ws =>
    ws.name?.toLowerCase().includes(workspaceSearch.toLowerCase())
  );

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <h1 style={{ fontSize:21, fontWeight:800, color:'#111827', margin:0 }}>Workspaces</h1>
        <button onClick={() => setShowModal(true)}
          style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 18px', background:'#6366f1', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:13, cursor:'pointer', boxShadow:'0 2px 8px rgba(99,102,241,0.22)' }}>
          <Ic.Plus/> Create Workspace
        </button>
      </div>

      {/* Search + Filter row */}
      <div style={{ display:'flex', gap:10, marginBottom:20, flexWrap:'wrap', alignItems:'center' }}>
        {/* Search bar */}
        <div style={{ position:'relative', flex:1, minWidth:200 }}>
          <span style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', display:'flex', pointerEvents:'none' }}>
            <Ic.Search/>
          </span>
          <input
            value={workspaceSearch}
            onChange={e => setWorkspaceSearch(e.target.value)}
            placeholder="Search workspaces..."
            style={{ width:'100%', paddingLeft:34, paddingRight:12, height:38, border:'1.5px solid #e5e7eb', borderRadius:10, fontSize:13, outline:'none', background:'#f9fafb', boxSizing:'border-box', color:'#374151', fontFamily:'inherit' }}
            onFocus={e => { e.target.style.border='1.5px solid #c7d2fe'; e.target.style.background='#fff'; }}
            onBlur={e => { e.target.style.border='1.5px solid #e5e7eb'; e.target.style.background='#f9fafb'; }}
          />
        </div>

        {/* Filter buttons */}
        {[{key:'all',label:'All'},{key:'owned',label:'Owned by me'},{key:'member',label:'Member of'}].map(f=>(
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{ padding:'7px 16px', borderRadius:8, border: filter===f.key ? 'none' : '1.5px solid #e5e7eb', background: filter===f.key ? '#6366f1' : '#fff', color: filter===f.key ? '#fff' : '#6b7280', fontWeight:600, fontSize:13, cursor:'pointer', whiteSpace:'nowrap' }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading || filterLoading
        ? <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))', gap:12 }}>
            {[1,2,3,4,5].map(i=><div key={i} style={{ height:120, background:'#f3f4f6', borderRadius:14 }}/>)}
          </div>
        : displayed.length === 0
          ? <div style={{ textAlign:'center', padding:'60px 0', color:'#9ca3af' }}>
              <div style={{ fontSize:36, marginBottom:10 }}>📋</div>
              <div style={{ fontWeight:600, fontSize:14, color:'#6b7280' }}>
                {workspaceSearch.trim() !== ''
                  ? <>No workspaces match "<span style={{ color:'#6366f1' }}>{workspaceSearch}</span>"</>
                  : 'No workspaces found'}
              </div>
            </div>
          : <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))', gap:12 }}>
              {displayed.map(ws=>(
                <WorkspaceCard key={ws.workspaceId} workspace={ws}
                  onClick={() => navigate(`/workspace/${ws.workspaceId}`)}
                  onDelete={(ws.ownerId===userId||role==='PLATFORM_ADMIN') ? () => setDeleteTarget(ws) : null}/>
              ))}
            </div>
      }
    </div>
  );
};

// ─── Boards Tab ────────────────────────────────────────────────────────────────
const BoardsTab = ({ myBoards, boardsLoading, navigate, boardsTab, setBoardsTab, boardSearch, setBoardSearch, workspaces, userId, role, setAnalyticsBoard, handleCloseBoard, setDeleteBoardTarget }) => {
  const filtered = myBoards.filter(b => {
    const matchTab = boardsTab === 'all' || b.visibility === boardsTab;
    const matchSearch = b.name?.toLowerCase().includes(boardSearch.toLowerCase());
    return matchTab && matchSearch;
  }).map(b => {
    const ws = workspaces.find(w => w.workspaceId === b.workspaceId);
    return { ...b, workspaceName: b.workspaceName || ws?.name || '' };
  });
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 21, fontWeight: 800, color: '#111827', margin: 0 }}>My Boards</h1>
      </div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', display: 'flex' }}><Ic.Search /></span>
          <input value={boardSearch} onChange={e => setBoardSearch(e.target.value)} placeholder="Search boards..."
            style={{ width: '100%', paddingLeft: 34, paddingRight: 12, height: 38, border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 13, outline: 'none', background: '#f9fafb', boxSizing: 'border-box' }} />
        </div>
        {[{ key: 'all', label: 'All' }, { key: 'PUBLIC', label: 'Public' }, { key: 'PRIVATE', label: 'Private' }].map(t => (
          <button key={t.key} onClick={() => setBoardsTab(t.key)}
            style={{ padding: '7px 15px', borderRadius: 8, border: boardsTab === t.key ? 'none' : '1.5px solid #e5e7eb', background: boardsTab === t.key ? '#6366f1' : '#fff', color: boardsTab === t.key ? '#fff' : '#6b7280', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            {t.label}
          </button>
        ))}
      </div>
      {boardsLoading
        ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 12 }}>{[1, 2, 3].map(i => <div key={i} style={{ height: 130, background: '#f3f4f6', borderRadius: 14 }} />)}</div>
        : filtered.length === 0
          ? <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}><div style={{ fontSize: 36, marginBottom: 10 }}>📋</div><div style={{ fontWeight: 600, fontSize: 14 }}>No boards found</div></div>
          : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 12 }}>
            {filtered.map((b, i) => (
              <BoardCard
                key={b.boardId}
                board={b}
                index={i}
                onClick={() => navigate(`/board/${b.boardId}`)}
                isBoardOwner={b.createdById === userId || role === 'PLATFORM_ADMIN'}
                onAnalytics={() => setAnalyticsBoard(b)}
                onClose={() => handleCloseBoard(b)}
                onDelete={() => setDeleteBoardTarget(b)}
              />
            ))}
          </div>
      }
    </div>
  );
};

// ─── Notifications Tab ─────────────────────────────────────────────────────────
const NotificationsTab = ({ notifications, onMarkRead, onMarkAll, onDeleteNotif, deletingNotif, onClearRead, clearingRead }) => (
  <div>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
      <h1 style={{ fontSize: 21, fontWeight: 800, color: '#111827', margin: 0 }}>Notifications</h1>
      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={onMarkAll} style={{ padding: '8px 15px', borderRadius: 8, border: '1.5px solid #e5e7eb', background: '#fff', color: '#6366f1', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>Mark all read</button>
        <button onClick={onClearRead} disabled={clearingRead} style={{ padding: '8px 15px', borderRadius: 8, border: '1.5px solid #fecaca', background: '#fff', color: '#ef4444', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>{clearingRead ? 'Clearing...' : 'Clear read'}</button>
      </div>
    </div>
    {notifications.length === 0
      ? <div style={{ textAlign: 'center', padding: '80px 0', color: '#9ca3af' }}><div style={{ fontSize: 44, marginBottom: 14 }}>🔔</div><div style={{ fontWeight: 600, fontSize: 14 }}>No notifications yet</div></div>
      : <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {notifications.map(n => (
          <div key={n.notificationId} onClick={() => onMarkRead(n.notificationId)}
            style={{ background: n.isRead ? '#fff' : '#eef2ff', border: '1px solid #f0f0f5', borderRadius: 12, padding: '13px 16px', display: 'flex', gap: 13, cursor: 'pointer', alignItems: 'flex-start' }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(99,102,241,0.08)'}
            onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
            <span style={{ fontSize: 19, flexShrink: 0, marginTop: 2 }}>{n.type === 'ASSIGNMENT' ? '👤' : n.type === 'COMMENT' ? '💬' : n.type === 'MOVE' ? '↗️' : n.type === 'DUE_DATE' ? '🗓' : '📣'}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#111827', marginBottom: 2 }}>{n.title}</div>
              <div style={{ fontSize: 12.5, color: '#6b7280' }}>{n.message}</div>
              <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 3 }}>{timeAgo(n.createdAt)}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
              {!n.isRead && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1' }} />}
              <button onClick={e => onDeleteNotif(e, n.notificationId)} disabled={deletingNotif === n.notificationId}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#d1d5db', fontSize: 15 }}>🗑</button>
            </div>
          </div>
        ))}
      </div>
    }
  </div>
);

// ─── My Cards Tab ──────────────────────────────────────────────────────────────
const MyCardsTab = ({ assignedCards, assignedCardsLoading, navigate }) => {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const filtered = assignedCards.filter(c => {
    const matchStatus = filter === 'all' || c.status === filter;
    const matchSearch = c.title?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });
  const overdueCount = assignedCards.filter(c => {
    if (!c.dueDate) return false;
    return new Date(c.dueDate.split('T')[0]) < new Date(new Date().toDateString());
  }).length;
  const doneCount = assignedCards.filter(c => c.status === 'DONE').length;
  const inProgressCount = assignedCards.filter(c => c.status === 'IN_PROGRESS').length;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 21, fontWeight: 800, color: '#111827', margin: 0 }}>My Cards</h1>
        <span style={{ fontSize: 12.5, color: '#9ca3af' }}>{assignedCards.length} card{assignedCards.length !== 1 ? 's' : ''} assigned</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 22 }}>
        {[
          { label: 'Total', value: assignedCards.length, bg: '#eef2ff', color: '#6366f1', icon: '📋' },
          { label: 'In Progress', value: inProgressCount, bg: '#eff6ff', color: '#2563eb', icon: '⚡' },
          { label: 'Overdue', value: overdueCount, bg: '#fef2f2', color: '#dc2626', icon: '⚠️' },
          { label: 'Done', value: doneCount, bg: '#f0fdf4', color: '#16a34a', icon: '✅' },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: '13px 15px', display: 'flex', alignItems: 'center', gap: 11 }}>
            <span style={{ fontSize: 20 }}>{s.icon}</span>
            <div><div style={{ fontSize: 21, fontWeight: 800, color: s.color }}>{s.value}</div><div style={{ fontSize: 11.5, color: '#6b7280', fontWeight: 500 }}>{s.label}</div></div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', display: 'flex' }}><Ic.Search /></span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search my cards..."
            style={{ width: '100%', paddingLeft: 34, paddingRight: 12, height: 38, border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 13, outline: 'none', background: '#f9fafb', boxSizing: 'border-box' }} />
        </div>
        {[{ key: 'all', label: 'All' }, { key: 'TO_DO', label: 'To Do' }, { key: 'IN_PROGRESS', label: 'In Progress' }, { key: 'IN_REVIEW', label: 'In Review' }, { key: 'DONE', label: 'Done' }].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{ padding: '7px 13px', borderRadius: 8, border: filter === f.key ? 'none' : '1.5px solid #e5e7eb', background: filter === f.key ? '#6366f1' : '#fff', color: filter === f.key ? '#fff' : '#6b7280', fontWeight: 600, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {f.label}
          </button>
        ))}
      </div>
      {assignedCardsLoading
        ? <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>{[1, 2, 3].map(i => <div key={i} style={{ height: 68, background: '#f3f4f6', borderRadius: 12 }} />)}</div>
        : filtered.length === 0
          ? <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}><div style={{ fontSize: 36, marginBottom: 10 }}>📋</div><div style={{ fontWeight: 600, fontSize: 14 }}>{assignedCards.length === 0 ? 'No cards assigned to you' : 'No cards match your filter'}</div></div>
          : <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {filtered.map(card => {
              const priority = PRIORITY_COLORS[card.priority];
              const status = STATUS_COLORS[card.status];
              const statusLabel = STATUS_LABELS[card.status] || card.status;
              const isOverdue = card.dueDate 
                ? new Date(card.dueDate.split('T')[0]) < new Date(new Date().toDateString()) 
                : false;
              return (
                <div key={card.cardId} onClick={() => card.boardId && navigate(`/board/${card.boardId}`)}
                  style={{ background: '#fff', border: `1px solid ${isOverdue ? '#fecaca' : '#f0f0f5'}`, borderRadius: 12, padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 13, cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 16px rgba(99,102,241,0.09)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
                  <div style={{ width: 4, height: 44, borderRadius: 4, background: priority?.color || '#e5e7eb', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.title}</span>
                      {isOverdue && <span style={{ fontSize: 10, fontWeight: 700, color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 20, padding: '1px 6px', flexShrink: 0 }}>OVERDUE</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      {card.status && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: status?.bg || '#f3f4f6', color: status?.color || '#6b7280', fontWeight: 600 }}>{statusLabel}</span>}
                      {card.priority && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: priority?.bg || '#f3f4f6', color: priority?.color || '#6b7280', fontWeight: 600 }}>{card.priority}</span>}
                      {card.dueDate && <span style={{ fontSize: 11, color: isOverdue ? '#dc2626' : '#9ca3af' }}>📅 {card.dueDate.split('T')[0]}</span>}
                    </div>
                  </div>
                  {(card.boardName || card.listName) && (
                    <div style={{ flexShrink: 0, textAlign: 'right' }}>
                      {card.boardName && <div style={{ fontSize: 11, color: '#6366f1', fontWeight: 600, marginBottom: 2 }}>📋 {card.boardName}</div>}
                      {card.listName && <div style={{ fontSize: 11, color: '#9ca3af' }}>in {card.listName}</div>}
                    </div>
                  )}
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="2" style={{ flexShrink: 0 }}><path strokeLinecap="round" d="M9 18l6-6-6-6" /></svg>
                </div>
              );
            })}
          </div>
      }
    </div>
  );
};

// ─── Main DashboardPage ────────────────────────────────────────────────────────
const DashboardPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaces } = useSelector(s => s.workspace);
  const { notifications, unreadCount } = useSelector(s => s.notifications);
  const { role, userId, email } = useSelector(s => s.auth);
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState('all');
  const [filteredWorkspaces, setFilteredWorkspaces] = useState([]);
  const [filterLoading, setFilterLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [myBoards, setMyBoards] = useState([]);
  const [boardsLoading, setBoardsLoading] = useState(true);
  const [boardsTab, setBoardsTab] = useState('all');
  const [boardSearch, setBoardSearch] = useState('');
  const [workspaceSearch, setWorkspaceSearch] = useState('');
  const [activeTab, setActiveTab] = useState(() => { return localStorage.getItem('activeDashboardTab') || 'dashboard'; });
  const [collapsed, setCollapsed] = useState(false);
  const [assignedCards, setAssignedCards] = useState([]);
  const [assignedCardsLoading, setAssignedCardsLoading] = useState(true);
  const [analyticsBoard, setAnalyticsBoard] = useState(null);   
  const [closeBoard, setCloseBoard] = useState(null);           
  const [deleteBoardTarget, setDeleteBoardTarget] = useState(null);

  const { showNotif, deletingNotif, clearingRead, handleBell, handleMarkRead, handleMarkAll, handleDeleteNotif, handleClearRead, loadNotifications, notifRef } = useNotificationHandlers();

  useNotifications();

  useEffect(() => {
    localStorage.setItem('activeDashboardTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    workspaceApi.getMyWorkspaces()
      .then(res => dispatch(setWorkspaces(res.data)))
      .catch(() => { })
      .finally(() => setLoading(false));
  }, [dispatch]);

  useEffect(() => {
    if (filter === 'all') { setFilteredWorkspaces(workspaces); return; }
    setFilterLoading(true);
    (async () => {
      try {
        const res = filter === 'owned' ? await workspaceApi.getByOwner(userId) : await workspaceApi.getByMember(userId);
        setFilteredWorkspaces(res.data);
      } catch { setFilteredWorkspaces([]); }
      finally { setFilterLoading(false); }
    })();
  }, [filter, userId, workspaces]);

  useEffect(() => { if (filter === 'all') setFilteredWorkspaces(workspaces); }, [workspaces, filter]);

  useEffect(() => {
    if (!userId) return;
    boardApi.getByMember(userId)
      .then(res => setMyBoards(Array.isArray(res.data) ? res.data : []))
      .catch(() => setMyBoards([]))
      .finally(() => setBoardsLoading(false));
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    cardApi.getByAssignee(userId)
      .then(res => setAssignedCards(Array.isArray(res.data) ? res.data : []))
      .catch(() => setAssignedCards([]))
      .finally(() => setAssignedCardsLoading(false));
  }, [userId]);

  useEffect(() => {
    if (location.state?.tab) {
      setActiveTab(location.state.tab);
      localStorage.setItem('activeDashboardTab', location.state.tab);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  useEffect(() => {
    if (activeTab === 'notifications') {
      loadNotifications();
    }
  }, [activeTab]);

  useEffect(() => {
    setWorkspaceSearch('');
  }, [activeTab]);

  const handleLogout = () => { dispatch({ type: 'auth/logout' }); localStorage.clear(); navigate('/'); };
  const handleCreate = (ws) => dispatch(addWorkspace(ws));
  const handleDeleteWorkspace = async () => {
    await workspaceApi.delete(deleteTarget.workspaceId);
    dispatch(removeWorkspace(deleteTarget.workspaceId));
    setDeleteTarget(null);
  };

  const handleCloseBoard = async (board) => {
    try {
      if (board.closed) {
        await boardApi.reopenBoard(board.boardId);
      } else {
        await boardApi.closeBoard(board.boardId);
      }
      setMyBoards(prev => prev.map(b =>
        b.boardId === board.boardId ? { ...b, closed: !b.closed } : b
      ));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update board.');
    }
  };

  const handleDeleteBoard = async () => {
    await boardApi.deleteBoard(deleteBoardTarget.boardId);
    setMyBoards(prev => prev.filter(b => b.boardId !== deleteBoardTarget.boardId));
    setDeleteBoardTarget(null);
  };

  // Determine if calendar should show (only on dashboard tab)
  const showCalendar = activeTab === 'dashboard';

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardTab workspaces={workspaces} myBoards={myBoards} assignedCards={assignedCards} loading={loading} boardsLoading={boardsLoading} assignedCardsLoading={assignedCardsLoading} navigate={navigate} setShowModal={setShowModal} userId={userId} role={role} setDeleteTarget={setDeleteTarget} setActiveTab={setActiveTab} setAnalyticsBoard={setAnalyticsBoard} handleCloseBoard={handleCloseBoard} setDeleteBoardTarget={setDeleteBoardTarget} />;
      case 'workspaces': return <WorkspacesTab workspaces={workspaces} loading={loading} filterLoading={filterLoading} navigate={navigate} setShowModal={setShowModal} userId={userId} role={role} setDeleteTarget={setDeleteTarget} filter={filter} setFilter={setFilter} filteredWorkspaces={filteredWorkspaces} workspaceSearch={workspaceSearch} setWorkspaceSearch={setWorkspaceSearch}/>;
      case 'boards': return <BoardsTab myBoards={myBoards} boardsLoading={boardsLoading} navigate={navigate} boardsTab={boardsTab} setBoardsTab={setBoardsTab} boardSearch={boardSearch} setBoardSearch={setBoardSearch} workspaces={workspaces} userId={userId} role={role} setAnalyticsBoard={setAnalyticsBoard} handleCloseBoard={handleCloseBoard} setDeleteBoardTarget={setDeleteBoardTarget} />;
      case 'my-cards': return <MyCardsTab assignedCards={assignedCards} assignedCardsLoading={assignedCardsLoading} navigate={navigate} />;
      case 'notifications': return <NotificationsTab notifications={notifications} onMarkRead={handleMarkRead} onMarkAll={handleMarkAll} onDeleteNotif={handleDeleteNotif} deletingNotif={deletingNotif} onClearRead={handleClearRead} clearingRead={clearingRead} />;
      default: return null;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f7f8fd', fontFamily: "'DM Sans','Segoe UI',system-ui,sans-serif" }}>
      {/* Left sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} unreadCount={unreadCount} collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Main column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar email={email} unreadCount={unreadCount} notifications={notifications} onBellClick={handleBell} showNotif={showNotif} onMarkRead={handleMarkRead} onMarkAll={handleMarkAll} onDeleteNotif={handleDeleteNotif} onLogout={handleLogout} deletingNotif={deletingNotif} clearingRead={clearingRead} onClearRead={handleClearRead} showSearch={true} notifRef={notifRef} />

        {/* Content row: main + calendar */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <main style={{ flex: 1, padding: '28px 28px', overflowY: 'auto', minWidth: 0 }}>
            {renderContent()}
          </main>

          {showCalendar && (
            <CalendarPanel assignedCards={assignedCards} />
          )}
        </div>
      </div>

      {showModal && <CreateWorkspaceModal onClose={() => setShowModal(false)} onCreate={handleCreate} />}
      {deleteTarget && <DeleteWorkspaceModal workspace={deleteTarget} onClose={() => setDeleteTarget(null)} onDelete={handleDeleteWorkspace} />}
      {analyticsBoard && (
        <BoardAnalyticsModal
          boardId={analyticsBoard.boardId}
          onClose={() => setAnalyticsBoard(null)}
        />
      )}
      {deleteBoardTarget && (
        <DeleteBoardModal
          board={deleteBoardTarget}
          onClose={() => setDeleteBoardTarget(null)}
          onDelete={handleDeleteBoard}
        />
      )}
    </div>
  );
};

export default DashboardPage;