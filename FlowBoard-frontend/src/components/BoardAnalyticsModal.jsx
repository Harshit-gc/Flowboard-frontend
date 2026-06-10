import { useEffect, useState } from 'react';
import { boardApi } from '../api/boardApi';
import { cardApi } from '../api/cardApi';

const BoardAnalyticsModal = ({ boardId, onClose }) => {
  const [analytics, setAnalytics] = useState(null);
  const [overdueCards, setOverdueCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const [analyticsRes, overdueRes] = await Promise.all([
          boardApi.getAnalytics(boardId),
          cardApi.getOverdueByBoard(boardId).catch(() => ({ data: [] })),
        ]);
        setAnalytics(analyticsRes.data);
        setOverdueCards(Array.isArray(overdueRes.data) ? overdueRes.data : []);
      } catch {
        setError('Failed to load analytics.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [boardId]);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
          width: '100%',
          maxWidth: overdueCards.length > 0 ? 780 : 480,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 24,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexShrink: 0 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: '#111827', margin: 0 }}>Board Analytics</h2>
            {analytics && (
              <p style={{ fontSize: 13, color: '#6b7280', marginTop: 3 }}>
                Overview for <span style={{ fontWeight: 600, color: '#374151' }}>{analytics.boardName}</span>
              </p>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 20, lineHeight: 1 }}>✕</button>
        </div>

        {/* Loading */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, background: '#f9fafb', borderRadius: 12 }}>
                <div style={{ height: 14, background: '#e5e7eb', borderRadius: 6, width: '33%' }} />
                <div style={{ height: 20, background: '#e5e7eb', borderRadius: 6, width: 60 }} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: 12, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: '#dc2626', fontSize: 13 }}>
            ⚠️ {error}
          </div>
        ) : analytics ? (
          <div style={{ display: 'flex', gap: 20, flex: 1, minHeight: 0 }}>

            {/* ── Left: Stats ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: '0 0 260px', minWidth: 0 }}>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#eef2ff', border: '1px solid #e0e7ff', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>📋</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Total Cards</span>
                </div>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#6366f1' }}>{analytics.totalCards ?? '—'}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#f5f3ff', border: '1px solid #ede9fe', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>📁</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Total Lists</span>
                </div>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#7c3aed' }}>{analytics.totalLists ?? '—'}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#f0fdfa', border: '1px solid #ccfbf1', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>👥</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Total Members</span>
                </div>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#0d9488' }}>{analytics.totalMembers ?? '—'}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#f9fafb', border: '1px solid #f0f0f5', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>🔒</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Board Status</span>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: analytics.closed ? '#fee2e2' : '#dcfce7', color: analytics.closed ? '#dc2626' : '#16a34a' }}>
                  {analytics.closed ? 'Closed' : 'Open'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>⚠️</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Overdue Cards</span>
                </div>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#dc2626' }}>{overdueCards.length}</span>
              </div>
            </div>

            {/* ── Right: Overdue Card Details ── */}
            {overdueCards.length > 0 && (
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: '12px 14px', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#ef4444', letterSpacing: '0.08em', marginBottom: 10, flexShrink: 0 }}>
                    OVERDUE CARD DETAILS
                  </p>
                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 2, maxHeight: 320 }}>
                    {overdueCards.map((card) => (
                      <div key={card.cardId} style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 12px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, flexShrink: 0 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 3 }}>
                            {card.title}
                          </p>
                          {card.dueDate && (
                            <p style={{ fontSize: 11, color: '#ef4444' }}>
                              📅 Due {card.dueDate.split('T')[0]}
                            </p>
                          )}
                        </div>
                        {card.priority && (
                          <span style={{ fontSize: 10, fontWeight: 700, background: '#fee2e2', color: '#dc2626', padding: '3px 8px', borderRadius: 20, flexShrink: 0, whiteSpace: 'nowrap' }}>
                            {card.priority}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{ width: '100%', marginTop: 20, padding: '11px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#6b7280', cursor: 'pointer', background: '#fff', flexShrink: 0 }}
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default BoardAnalyticsModal;