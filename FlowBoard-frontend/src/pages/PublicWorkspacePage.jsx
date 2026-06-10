import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { workspaceApi } from '../api/workspaceApi';
import { boardApi } from '../api/boardApi';
import { authApi } from '../api/authApi';

// ─── Colors ───────────────────────────────────────────────────────────────────
const WS_COLORS   = ['#6366f1','#f59e0b','#10b981','#ef4444','#8b5cf6','#0ea5e9','#f97316','#14b8a6'];
const BOARD_COLORS= ['#6366f1','#f59e0b','#10b981','#ef4444','#8b5cf6','#0ea5e9'];
const wsColor     = (id) => WS_COLORS[(id || 0) % WS_COLORS.length];
const boardColor  = (i)  => BOARD_COLORS[i % BOARD_COLORS.length];

// ─── Navbar ───────────────────────────────────────────────────────────────────
const Navbar = ({ onLogin, onRegister, onHome }) => (
  <nav style={{
    background: '#fff', borderBottom: '1px solid #eee',
    padding: '0 40px', height: 60,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    position: 'sticky', top: 0, zIndex: 100,
  }}>
    <div style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer' }} onClick={onHome}>
      <div style={{ width:28, height:28, borderRadius:7, background:'linear-gradient(135deg,#4f46e5,#7c3aed)', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M4 6h16M4 10h10M4 14h16M4 18h10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
      </div>
      <span style={{ fontWeight:800, fontSize:17, color:'#1e1b4b', letterSpacing:'-0.3px' }}>Flowboard</span>
    </div>

    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
      <button onClick={onHome}
        style={{ padding:'7px 16px', border:'1.5px solid #e5e7eb', borderRadius:8, background:'#fff', color:'#374151', fontWeight:600, fontSize:13, cursor:'pointer' }}>
        ← Back
      </button>
      <button onClick={onLogin}
        style={{ padding:'7px 16px', border:'1.5px solid #d1d5db', borderRadius:8, background:'#fff', color:'#374151', fontWeight:600, fontSize:13, cursor:'pointer' }}>
        Log in
      </button>
      <button onClick={onRegister}
        style={{ padding:'7px 16px', border:'none', borderRadius:8, background:'#4f46e5', color:'#fff', fontWeight:600, fontSize:13, cursor:'pointer' }}>
        Sign up free
      </button>
    </div>
  </nav>
);

// ─── Board Card (read-only) ───────────────────────────────────────────────────
const BoardCard = ({ board, index, onJoinClick }) => {
  const color = boardColor(index);
  const icons = ['📊','🎯','📱','🚀','💡','🔧'];
  const icon  = icons[index % icons.length];

  return (
    <div
      style={{ background:'#fff', border:'1px solid #f0f0f7', borderRadius:14, overflow:'hidden', transition:'box-shadow 0.15s, border-color 0.15s', cursor:'default', position:'relative' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow='0 4px 20px rgba(99,102,241,0.1)'; e.currentTarget.style.borderColor='#e0e0f7'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow='none'; e.currentTarget.style.borderColor='#f0f0f7'; }}>

      <div style={{ height:6, background:color }}/>

      <div style={{ padding:'16px 18px 18px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
          <div style={{ width:38, height:38, borderRadius:10, background:color+'18', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
            {icon}
          </div>
          <div style={{ fontWeight:700, fontSize:14, color:'#1e1b4b', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
            {board.name}
          </div>
        </div>

        {board.description && (
          <div style={{ fontSize:12, color:'#6b7280', lineHeight:1.5, marginBottom:10,
            display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>
            {board.description}
          </div>
        )}

        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginTop:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:5, fontSize:11.5, color:'#9ca3af' }}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2"/>
              <path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
            Sign in to open
          </div>
          <button onClick={onJoinClick}
            style={{ fontSize:11.5, fontWeight:700, color:'#4f46e5', background:'#eef2ff', border:'none', borderRadius:6, padding:'4px 10px', cursor:'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background='#e0e7ff'}
            onMouseLeave={e => e.currentTarget.style.background='#eef2ff'}>
            Join →
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Contribute Banner ────────────────────────────────────────────────────────
const ContributeBanner = ({ onLogin, onRegister }) => (
  <div style={{
    background:'linear-gradient(120deg,#eef0ff,#e8e4ff)',
    borderRadius:16, padding:'28px 32px',
    display:'flex', alignItems:'center', justifyContent:'space-between',
    gap:24, marginBottom:36, flexWrap:'wrap',
  }}>
    <div style={{ display:'flex', alignItems:'flex-start', gap:16 }}>
      <div style={{ width:48, height:48, borderRadius:'50%', background:'#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, boxShadow:'0 2px 10px rgba(99,102,241,0.15)', fontSize:22 }}>
        🚀
      </div>
      <div>
        <div style={{ fontWeight:800, fontSize:16, color:'#1e1b4b', marginBottom:5 }}>
          Want to contribute to this workspace?
        </div>
        <div style={{ fontSize:13, color:'#6b7280', lineHeight:1.6, maxWidth:420 }}>
          Sign in or create a free account to join boards, create cards, leave comments, and collaborate with the team in real time.
        </div>
      </div>
    </div>
    <div style={{ display:'flex', gap:10, flexShrink:0 }}>
      <button onClick={onLogin}
        style={{ padding:'10px 22px', border:'1.5px solid #d1d5db', borderRadius:9, background:'#fff', color:'#374151', fontWeight:700, fontSize:13, cursor:'pointer' }}>
        Log in
      </button>
      <button onClick={onRegister}
        style={{ padding:'10px 22px', border:'none', borderRadius:9, background:'#4f46e5', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', boxShadow:'0 4px 14px rgba(79,70,229,0.3)' }}>
        Sign up free
      </button>
    </div>
  </div>
);

// ─── Main PublicWorkspacePage ─────────────────────────────────────────────────
const PublicWorkspacePage = () => {
  const { workspaceId } = useParams();
  const navigate        = useNavigate();

  const [workspace, setWorkspace]     = useState(null);
  const [boards,    setBoards]        = useState([]);
  const [ownerName, setOwnerName]     = useState('');
  const [loading,   setLoading]       = useState(true);
  const [error,     setError]         = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [wsRes, boardRes] = await Promise.all([
          workspaceApi.getById(workspaceId),
          boardApi.getByWorkspace(workspaceId),
        ]);

        if (wsRes.data?.visibility !== 'PUBLIC') {
          setError('This workspace is private.');
          setLoading(false);
          return;
        }

        setWorkspace(wsRes.data);
        setBoards(Array.isArray(boardRes.data) ? boardRes.data : []);

        if (wsRes.data?.ownerId) {
          try {
            const ownerRes = await authApi.getProfile(wsRes.data.ownerId);
            setOwnerName(ownerRes.data?.fullName || ownerRes.data?.username || 'Unknown');
          } catch { setOwnerName('Unknown'); }
        }
      } catch {
        setError('Workspace not found.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [workspaceId]);

  const color = wsColor(workspace?.workspaceId);

  const goLogin    = () => navigate('/login');
  const goRegister = () => navigate('/register');
  const goHome     = () => navigate('/');

  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#f7f8fd', fontFamily:"'DM Sans','Segoe UI',sans-serif" }}>
      <Navbar onLogin={goLogin} onRegister={goRegister} onHome={goHome}/>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'calc(100vh - 60px)' }}>
        <div style={{ width:36, height:36, border:'4px solid #e0e0f7', borderTopColor:'#6366f1', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight:'100vh', background:'#f7f8fd', fontFamily:"'DM Sans','Segoe UI',sans-serif" }}>
      <Navbar onLogin={goLogin} onRegister={goRegister} onHome={goHome}/>
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'calc(100vh - 60px)', gap:16 }}>
        <div style={{ fontSize:48 }}>🔒</div>
        <div style={{ fontSize:18, fontWeight:700, color:'#1e1b4b' }}>{error}</div>
        <div style={{ fontSize:14, color:'#6b7280' }}>You need to be logged in to view private workspaces.</div>
        <div style={{ display:'flex', gap:10, marginTop:8 }}>
          <button onClick={goLogin}  style={{ padding:'10px 22px', border:'1.5px solid #d1d5db', borderRadius:9, background:'#fff', color:'#374151', fontWeight:700, fontSize:13, cursor:'pointer' }}>Log in</button>
          <button onClick={goRegister} style={{ padding:'10px 22px', border:'none', borderRadius:9, background:'#4f46e5', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer' }}>Sign up</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:'#f7f8fd', fontFamily:"'DM Sans','Segoe UI',sans-serif" }}>
      <Navbar onLogin={goLogin} onRegister={goRegister} onHome={goHome}/>

      <main style={{ maxWidth:1100, margin:'0 auto', padding:'40px 32px' }}>

        <div style={{ display:'flex', alignItems:'flex-start', gap:18, marginBottom:32 }}>
          {/* Icon */}
          <div style={{ width:60, height:60, borderRadius:16, background:color+'20', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, boxShadow:`0 4px 14px ${color}22` }}>
            <span style={{ fontSize:28, fontWeight:800, color:color }}>
              {workspace?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>

          <div style={{ flex:1 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:5, flexWrap:'wrap' }}>
              <h1 style={{ fontSize:22, fontWeight:800, color:'#1e1b4b', margin:0 }}>{workspace?.name}</h1>
              <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, fontWeight:600, color:'#16a34a', background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:6, padding:'3px 10px' }}>
                <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 010 20"/>
                </svg>
                Public
              </span>
            </div>

            {workspace?.description && (
              <p style={{ fontSize:14, color:'#6b7280', margin:'0 0 8px', lineHeight:1.6, maxWidth:600 }}>
                {workspace.description}
              </p>
            )}

            <div style={{ fontSize:13, color:'#9ca3af', display:'flex', alignItems:'center', gap:6 }}>
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="4"/><path strokeLinecap="round" d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
              </svg>
              Created by <strong style={{ color:'#374151', marginLeft:3 }}>{ownerName}</strong>
              {workspace?.memberCount != null && (
                <>
                  <span style={{ color:'#e5e7eb' }}>·</span>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" d="M17 20h5v-2a4 4 0 00-5-3.5M9 20H4v-2a4 4 0 015-3.5m0 0a4 4 0 118 0"/>
                  </svg>
                  {workspace.memberCount} member{workspace.memberCount !== 1 ? 's' : ''}
                </>
              )}
            </div>
          </div>
        </div>
        <ContributeBanner onLogin={goLogin} onRegister={goRegister}/>

        {/* ── Boards Section ── */}
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
            <div style={{ width:3, height:20, borderRadius:2, background:'#6366f1' }}/>
            <h2 style={{ fontSize:16, fontWeight:700, color:'#1e1b4b', margin:0 }}>
              Boards
              <span style={{ marginLeft:8, fontSize:13, fontWeight:500, color:'#9ca3af' }}>
                ({boards.length})
              </span>
            </h2>
          </div>

          {boards.length === 0 ? (
            <div style={{ textAlign:'center', padding:'56px 0', color:'#9ca3af' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
              <div style={{ fontWeight:600, fontSize:15, color:'#6b7280', marginBottom:6 }}>No boards yet</div>
              <div style={{ fontSize:13, color:'#9ca3af' }}>Sign in to create the first board in this workspace.</div>
              <div style={{ display:'flex', gap:10, justifyContent:'center', marginTop:18 }}>
                <button onClick={goLogin} style={{ padding:'9px 20px', border:'1.5px solid #d1d5db', borderRadius:9, background:'#fff', color:'#374151', fontWeight:700, fontSize:13, cursor:'pointer' }}>Log in</button>
                <button onClick={goRegister} style={{ padding:'9px 20px', border:'none', borderRadius:9, background:'#4f46e5', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer' }}>Sign up free</button>
              </div>
            </div>
          ) : (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))', gap:16 }}>
              {boards.map((board, i) => (
                <BoardCard key={board.boardId} board={board} index={i} onJoinClick={goRegister}/>
              ))}

              <div onClick={goRegister}
                style={{ border:'2px dashed #e0e0f0', borderRadius:14, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8, cursor:'pointer', color:'#9ca3af', minHeight:140, transition:'border-color 0.15s, color 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor='#6366f1'; e.currentTarget.style.color='#6366f1'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='#e0e0f0'; e.currentTarget.style.color='#9ca3af'; }}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M12 5v14M5 12h14"/></svg>
                <span style={{ fontSize:13, fontWeight:600 }}>Sign up to create a board</span>
              </div>
            </div>
          )}
        </div>

        <div style={{ marginTop:48, textAlign:'center', padding:'36px 32px', background:'#fff', borderRadius:16, border:'1px solid #f0f0f5', boxShadow:'0 2px 12px rgba(99,102,241,0.06)' }}>
          <div style={{ fontSize:24, marginBottom:12 }}>✨</div>
          <h3 style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', margin:'0 0 8px' }}>
            Ready to get started?
          </h3>
          <p style={{ fontSize:14, color:'#6b7280', margin:'0 0 20px', lineHeight:1.6 }}>
            Join Flowboard for free and start collaborating with your team on boards, cards, and tasks — all in one place.
          </p>
          <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
            <button onClick={goRegister}
              style={{ padding:'12px 28px', border:'none', borderRadius:10, background:'#4f46e5', color:'#fff', fontWeight:700, fontSize:14, cursor:'pointer', boxShadow:'0 4px 14px rgba(79,70,229,0.3)' }}>
              Create a free account
            </button>
            <button onClick={goLogin}
              style={{ padding:'12px 28px', border:'1.5px solid #d1d5db', borderRadius:10, background:'#fff', color:'#374151', fontWeight:700, fontSize:14, cursor:'pointer' }}>
              Already have an account? Log in
            </button>
          </div>
        </div>

      </main>
    </div>
  );
};

export default PublicWorkspacePage;