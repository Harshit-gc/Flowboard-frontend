import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { boardApi } from '../api/boardApi';
import { listApi } from '../api/listApi';
import { cardApi } from '../api/cardApi';
import { PRIORITY_COLORS, STATUS_COLORS } from '../utils/constants';
import { formatDateShort } from '../utils/dateUtils';

// ─── Read-only Card ──────────────────────────────────────────────────────────
function ReadOnlyCard({ card }) {
  const [expanded, setExpanded] = useState(false);
  const priority = card.priority && PRIORITY_COLORS[card.priority];
  const status   = card.status   && STATUS_COLORS[card.status];

  return (
    <div
      onClick={() => setExpanded(e => !e)}
      style={{
        background: '#fff',
        border: '1px solid #e8eaf6',
        borderRadius: 10,
        padding: '10px 12px',
        cursor: 'pointer',
        transition: 'box-shadow 0.15s',
        boxShadow: '0 1px 3px rgba(99,102,241,0.04)',
      }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(99,102,241,0.1)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = '0 1px 3px rgba(99,102,241,0.04)'}
    >
      <div style={{ fontWeight: 600, fontSize: 13, color: '#1e1b4b', lineHeight: 1.4, marginBottom: 6 }}>
        {card.title}
      </div>

      {/* Badges row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: expanded && card.description ? 8 : 0 }}>
        {priority && (
          <span style={{
            fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 5,
            background: priority.bg, color: priority.color, border: `1px solid ${priority.border}`,
          }}>{card.priority}</span>
        )}
        {status && (
          <span style={{
            fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 5,
            background: status.bg, color: status.color, border: `1px solid ${status.border}`,
          }}>{card.status?.replace('_', ' ')}</span>
        )}
        {card.dueDate && (
          <span style={{ fontSize: 10, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 3 }}>
            <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2"/><path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18"/>
            </svg>
            {formatDateShort(card.dueDate)}
          </span>
        )}
      </div>

      {/* Expanded description */}
      {expanded && card.description && (
        <div style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.5, borderTop: '1px solid #f0f0f7', paddingTop: 8 }}>
          {card.description}
        </div>
      )}

      {/* Read-only badge */}
      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 9, color: '#d1d5db', fontWeight: 600, letterSpacing: '0.05em' }}>VIEW ONLY</span>
      </div>
    </div>
  );
}

// ─── Read-only List Column ────────────────────────────────────────────────────
function ReadOnlyList({ list, cards }) {
  return (
    <div style={{
      background: '#f4f5fb',
      borderRadius: 12,
      padding: '12px 12px 14px',
      width: 270,
      flexShrink: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      maxHeight: 'calc(100vh - 180px)',
      overflowY: 'auto',
    }}>
      {/* List header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontWeight: 700, fontSize: 13, color: '#1e1b4b' }}>{list.name}</span>
        <span style={{
          background: '#e0e7ff', color: '#4f46e5',
          fontSize: 11, fontWeight: 700, borderRadius: 12,
          padding: '1px 8px', minWidth: 20, textAlign: 'center',
        }}>{cards.length}</span>
      </div>

      {/* Cards */}
      {cards.length === 0 ? (
        <div style={{
          textAlign: 'center', color: '#d1d5db', fontSize: 12,
          padding: '20px 0', border: '1.5px dashed #e5e7eb', borderRadius: 8,
        }}>No cards</div>
      ) : (
        cards.map(card => <ReadOnlyCard key={card.cardId || card.id} card={card} />)
      )}
    </div>
  );
}

// ─── Navbar ──────────────────────────────────────────────────────────────────
function Navbar({ boardName, onHome, onLogin, onRegister }) {
  return (
    <nav style={{
      background: 'rgba(0,0,0,0.35)',
      backdropFilter: 'blur(8px)',
      borderBottom: '1px solid rgba(255,255,255,0.1)',
      padding: '0 24px',
      height: 56,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      position: 'sticky', top: 0, zIndex: 100,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }} onClick={onHome}>
          <div style={{ width: 26, height: 26, borderRadius: 6, background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M4 6h16M4 10h10M4 14h16M4 18h10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 15, color: '#fff' }}>Flowboard</span>
        </div>
        <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 16 }}>/</span>
        <span style={{ fontWeight: 600, fontSize: 14, color: '#fff' }}>{boardName}</span>
        <span style={{
          background: 'rgba(255,255,255,0.15)', color: '#fff',
          fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
          letterSpacing: '0.05em',
        }}>VIEW ONLY</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button onClick={onHome}
          style={{ padding: '6px 14px', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 7, background: 'rgba(255,255,255,0.1)', color: '#fff', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
          ← Back
        </button>
        <button onClick={onLogin}
          style={{ padding: '6px 14px', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 7, background: 'rgba(255,255,255,0.1)', color: '#fff', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
          Log in
        </button>
        <button onClick={onRegister}
          style={{ padding: '6px 14px', border: 'none', borderRadius: 7, background: '#4f46e5', color: '#fff', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
          Sign up free
        </button>
      </div>
    </nav>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function PublicBoardPage() {
  const { boardId } = useParams();
  const navigate = useNavigate();

  const [board,   setBoard]   = useState(null);
  const [lists,   setLists]   = useState([]);
  const [cardsMap, setCardsMap] = useState({}); // listId → cards[]
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const boardRes = await boardApi.getById(boardId);
        const b = boardRes.data;

        if (b?.visibility !== 'PUBLIC') {
          setError('This board is private.');
          setLoading(false);
          return;
        }

        setBoard(b);

        const listsRes = await listApi.getByBoard(boardId);
        const fetchedLists = Array.isArray(listsRes.data) ? listsRes.data.filter(l => !l.archived) : [];
        setLists(fetchedLists);

        // Fetch cards for each list in parallel
        const cardEntries = await Promise.all(
          fetchedLists.map(async (list) => {
            try {
              const res = await cardApi.getByList(list.listId || list.id);
              return [list.listId || list.id, Array.isArray(res.data) ? res.data : []];
            } catch {
              return [list.listId || list.id, []];
            }
          })
        );
        setCardsMap(Object.fromEntries(cardEntries));
      } catch {
        setError('Board not found.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [boardId]);

  // Background style
  const bgStyle = (() => {
    if (!board?.background) return { background: '#1d2b3a' };
    const bg = board.background;
    if (bg.startsWith('http') || bg.startsWith('/')) return { backgroundImage: `url(${bg})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(bg)) return { background: bg };
    return { background: '#1d2b3a' };
  })();

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f8fd' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #e0e7ff', borderTopColor: '#4f46e5', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div style={{ color: '#6b7280', fontSize: 14 }}>Loading board…</div>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: '100vh', background: '#f7f8fd', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 48 }}>🔒</div>
      <div style={{ fontWeight: 700, fontSize: 20, color: '#1e1b4b' }}>{error}</div>
      <p style={{ color: '#6b7280', fontSize: 14 }}>You need to be logged in to view private boards.</p>
      <div style={{ display: 'flex', gap: 12 }}>
        <button onClick={() => navigate('/login')} style={{ padding: '10px 24px', border: '1.5px solid #d1d5db', borderRadius: 8, background: '#fff', color: '#374151', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>Log in</button>
        <button onClick={() => navigate('/register')} style={{ padding: '10px 24px', border: 'none', borderRadius: 8, background: '#4f46e5', color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>Sign up</button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', ...bgStyle, display: 'flex', flexDirection: 'column' }}>
      {/* Dark overlay for readability */}
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 0 }} />

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Navbar
          boardName={board?.name}
          onHome={() => navigate('/')}
          onLogin={() => navigate('/login')}
          onRegister={() => navigate('/register')}
        />

        {/* Board info bar */}
        <div style={{
          background: 'rgba(0,0,0,0.2)',
          backdropFilter: 'blur(4px)',
          padding: '10px 24px',
          display: 'flex', alignItems: 'center', gap: 16,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}>
          <div>
            <span style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>{board?.name}</span>
            {board?.description && (
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', marginLeft: 12 }}>{board.description}</span>
            )}
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 010 20"/>
              </svg>
              Public board
            </span>
            <span style={{
              fontSize: 11, fontWeight: 600,
              background: 'rgba(239,68,68,0.2)', color: '#fca5a5',
              padding: '3px 10px', borderRadius: 20,
              border: '1px solid rgba(239,68,68,0.3)',
            }}>
              🔒 Read-only — log in to make changes
            </span>
          </div>
        </div>

        {/* Lists area */}
        <div style={{
          flex: 1,
          overflowX: 'auto',
          padding: '20px 24px',
          display: 'flex',
          gap: 14,
          alignItems: 'flex-start',
        }}>
          {lists.length === 0 ? (
            <div style={{
              margin: 'auto',
              textAlign: 'center', color: 'rgba(255,255,255,0.5)',
              fontSize: 15, padding: '60px 0',
            }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
              This board has no lists yet.
            </div>
          ) : (
            lists.map(list => (
              <ReadOnlyList
                key={list.listId || list.id}
                list={list}
                cards={cardsMap[list.listId || list.id] || []}
              />
            ))
          )}

          {/* CTA column */}
          <div style={{
            width: 270, flexShrink: 0,
            background: 'rgba(255,255,255,0.08)',
            border: '1.5px dashed rgba(255,255,255,0.2)',
            borderRadius: 12, padding: '24px 16px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
            backdropFilter: 'blur(4px)',
          }}>
            <div style={{ fontSize: 28 }}>✏️</div>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#fff', textAlign: 'center' }}>
              Want to add lists or cards?
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center', lineHeight: 1.5 }}>
              Log in or sign up to collaborate on this board.
            </div>
            <button onClick={() => navigate('/login')}
              style={{ width: '100%', padding: '9px 0', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, background: 'rgba(255,255,255,0.1)', color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              Log in
            </button>
            <button onClick={() => navigate('/register')}
              style={{ width: '100%', padding: '9px 0', border: 'none', borderRadius: 8, background: '#4f46e5', color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              Sign up free
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}