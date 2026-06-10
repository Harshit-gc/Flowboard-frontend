import { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

const WelcomePage = () => {
  const navigate   = useNavigate();
  const location   = useLocation();
  const { email }  = useSelector(s => s.auth);

  // name passed from RegisterPage via location.state
  const fullName   = location.state?.fullName || email?.split('@')[0] || 'there';
  const firstName  = fullName.split(' ')[0];

  const [countdown, setCountdown] = useState(60);
  const [progress,  setProgress]  = useState(0);
  const [animIn,    setAnimIn]    = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    // Trigger entrance animation
    const t = setTimeout(() => setAnimIn(true), 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        const next = c - 1;
        setProgress(((60 - next) / 60) * 100);
        if (next <= 0) {
          clearInterval(timerRef.current);
          navigate('/dashboard');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [navigate]);

  const goNow = () => {
    clearInterval(timerRef.current);
    navigate('/dashboard');
  };

  const goProfile = () => {
    clearInterval(timerRef.current);
    navigate('/profile');
  };

  const cards = [
    {
      icon: '🗂️',
      title: 'Create Workspaces',
      desc: 'Organise your projects into dedicated spaces for every team.',
      color: '#6366f1',
      bg: '#eef2ff',
    },
    {
      icon: '📋',
      title: 'Build Kanban Boards',
      desc: 'Visualise work as cards that flow through your custom lists.',
      color: '#10b981',
      bg: '#ecfdf5',
    },
    {
      icon: '🤝',
      title: 'Collaborate Live',
      desc: 'Invite teammates, assign tasks, and comment in real time.',
      color: '#f59e0b',
      bg: '#fffbeb',
    },
    {
      icon: '🔐',
      title: 'Secure Your Account',
      desc: 'Set a security question now so you can recover access anytime.',
      color: '#ef4444',
      bg: '#fef2f2',
      action: true,
    },
  ];

  // Inline keyframe styles injected once
  const styleTag = `
    @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=DM+Sans:wght@400;500;600&display=swap');

    @keyframes floatA { 0%,100%{transform:translateY(0) rotate(0deg)} 50%{transform:translateY(-18px) rotate(4deg)} }
    @keyframes floatB { 0%,100%{transform:translateY(0) rotate(0deg)} 50%{transform:translateY(-12px) rotate(-3deg)} }
    @keyframes floatC { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-22px)} }
    @keyframes spin   { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes fadeUp { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }
    @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:0.55} }
    @keyframes shimmer{
      0%   { background-position: -400px 0 }
      100% { background-position:  400px 0 }
    }

    .welcome-card {
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .welcome-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 32px rgba(0,0,0,0.1);
    }
    .go-btn {
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .go-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(99,102,241,0.4);
    }
    .go-btn:active { transform: scale(0.97); }
  `;

  return (
    <>
      <style>{styleTag}</style>

      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f8f7ff 0%, #f0f9ff 50%, #fdf4ff 100%)',
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
        position: 'relative',
        overflow: 'hidden',
      }}>

        {/* ── Decorative background blobs ── */}
        <div style={{ position:'absolute', inset:0, pointerEvents:'none', overflow:'hidden' }}>
          <div style={{ position:'absolute', top:-120, left:-80, width:420, height:420, borderRadius:'50%', background:'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)', animation:'floatA 7s ease-in-out infinite' }}/>
          <div style={{ position:'absolute', bottom:-100, right:-60, width:360, height:360, borderRadius:'50%', background:'radial-gradient(circle, rgba(16,185,129,0.1) 0%, transparent 70%)', animation:'floatB 9s ease-in-out infinite' }}/>
          <div style={{ position:'absolute', top:'40%', right:'8%', width:200, height:200, borderRadius:'50%', background:'radial-gradient(circle, rgba(245,158,11,0.1) 0%, transparent 70%)', animation:'floatC 6s ease-in-out infinite' }}/>

          {/* Grid pattern */}
          <svg style={{ position:'absolute', inset:0, width:'100%', height:'100%', opacity:0.03 }}>
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#6366f1" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)"/>
          </svg>

          {/* Floating emoji decorations */}
          <div style={{ position:'absolute', top:'12%', left:'6%', fontSize:28, opacity:0.18, animation:'floatA 8s ease-in-out infinite' }}>✦</div>
          <div style={{ position:'absolute', top:'25%', right:'5%', fontSize:20, opacity:0.14, animation:'floatB 6s ease-in-out infinite' }}>◈</div>
          <div style={{ position:'absolute', bottom:'18%', left:'4%', fontSize:22, opacity:0.12, animation:'floatC 10s ease-in-out infinite' }}>⬡</div>
          <div style={{ position:'absolute', bottom:'30%', right:'8%', fontSize:18, opacity:0.14, animation:'floatA 7s ease-in-out infinite 2s' }}>✦</div>
        </div>

        {/* ── Main content ── */}
        <div style={{
          position: 'relative', zIndex: 1,
          maxWidth: 780, margin: '0 auto',
          padding: '56px 24px 64px',
          opacity: animIn ? 1 : 0,
          transform: animIn ? 'translateY(0)' : 'translateY(20px)',
          transition: 'opacity 0.6s ease, transform 0.6s ease',
        }}>

          {/* Logo */}
          <div style={{ display:'flex', justifyContent:'center', marginBottom:40 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:40, height:40, borderRadius:12, background:'linear-gradient(135deg,#6366f1,#818cf8)', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 4px 14px rgba(99,102,241,0.35)' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="8"  cy="8"  r="2.5" fill="#fff" opacity="0.9"/>
                  <circle cx="16" cy="8"  r="2.5" fill="#fff" opacity="0.9"/>
                  <circle cx="8"  cy="16" r="2.5" fill="#fff" opacity="0.9"/>
                  <circle cx="16" cy="16" r="2.5" fill="#fff" opacity="0.9"/>
                </svg>
              </div>
              <span style={{ fontFamily:"'Sora',sans-serif", fontWeight:800, fontSize:20, color:'#111827', letterSpacing:'-0.4px' }}>Flowboard</span>
            </div>
          </div>

          {/* Hero section */}
          <div style={{ textAlign:'center', marginBottom:48 }}>
            {/* Confetti badge */}
            <div style={{ display:'inline-flex', alignItems:'center', gap:7, background:'#fff', border:'1.5px solid #e0e7ff', borderRadius:999, padding:'6px 16px', marginBottom:20, boxShadow:'0 2px 8px rgba(99,102,241,0.08)' }}>
              <span style={{ fontSize:16 }}>🎉</span>
              <span style={{ fontSize:12.5, fontWeight:700, color:'#6366f1', letterSpacing:'0.04em' }}>ACCOUNT CREATED</span>
            </div>

            <h1 style={{ fontFamily:"'Sora',sans-serif", fontSize: 'clamp(28px,5vw,44px)', fontWeight:800, color:'#111827', lineHeight:1.15, margin:'0 0 14px', letterSpacing:'-0.8px' }}>
              Hello, {firstName}! 👋
            </h1>

            <p style={{ fontSize:17, color:'#6b7280', lineHeight:1.7, maxWidth:520, margin:'0 auto 8px', fontWeight:400 }}>
              Welcome to <strong style={{ color:'#6366f1', fontWeight:700 }}>Flowboard</strong> — your new home for organised, focused, and joyful teamwork.
            </p>
            <p style={{ fontSize:14.5, color:'#9ca3af', lineHeight:1.6, maxWidth:460, margin:'0 auto' }}>
              Your journey to delivering faster starts right here. Here's what you can do to get started:
            </p>
          </div>

          {/* Feature cards */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:14, marginBottom:40 }}>
            {cards.map((card, i) => (
              <div key={i} className="welcome-card"
                onClick={card.action ? goProfile : undefined}
                style={{
                  background:'#fff', borderRadius:16, padding:'20px 16px',
                  border:`1.5px solid ${card.action ? card.color + '40' : '#f0f0f5'}`,
                  cursor: card.action ? 'pointer' : 'default',
                  boxShadow:'0 2px 12px rgba(0,0,0,0.05)',
                  animation:`fadeUp 0.5s ease both`,
                  animationDelay:`${0.1 + i * 0.08}s`,
                  position:'relative', overflow:'hidden',
                }}>
                {card.action && (
                  <div style={{ position:'absolute', top:8, right:8, fontSize:10, fontWeight:700, color:card.color, background:card.bg, padding:'2px 7px', borderRadius:999 }}>
                    DO THIS →
                  </div>
                )}
                <div style={{ width:42, height:42, borderRadius:12, background:card.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, marginBottom:12 }}>
                  {card.icon}
                </div>
                <div style={{ fontFamily:"'Sora',sans-serif", fontWeight:700, fontSize:13.5, color:'#111827', marginBottom:6, lineHeight:1.3 }}>{card.title}</div>
                <div style={{ fontSize:12, color:'#9ca3af', lineHeight:1.5 }}>{card.desc}</div>
              </div>
            ))}
          </div>

          {/* Security reminder banner */}
          <div style={{
            background:'linear-gradient(135deg,#fef2f2 0%,#fff7ed 100%)',
            border:'1.5px solid #fecaca', borderRadius:14,
            padding:'16px 20px', marginBottom:36,
            display:'flex', alignItems:'flex-start', gap:14,
            animation:'fadeUp 0.5s ease 0.45s both',
          }}>
            <div style={{ fontSize:24, flexShrink:0, marginTop:2 }}>🔐</div>
            <div>
              <div style={{ fontWeight:700, fontSize:14, color:'#dc2626', marginBottom:3 }}>
                Don't forget to set your Security Question!
              </div>
              <div style={{ fontSize:13, color:'#9ca3af', lineHeight:1.6 }}>
                Head to your <strong style={{ color:'#374151' }}>Profile</strong> and set a security question + answer. This is the only way to recover your account if you forget your password.
              </div>
            </div>
            <button onClick={goProfile}
              style={{ flexShrink:0, padding:'8px 14px', borderRadius:9, border:'1.5px solid #fecaca', background:'#fff', color:'#dc2626', fontWeight:700, fontSize:12, cursor:'pointer', whiteSpace:'nowrap', marginTop:2 }}
              onMouseEnter={e => e.currentTarget.style.background='#fef2f2'}
              onMouseLeave={e => e.currentTarget.style.background='#fff'}>
              Set Now →
            </button>
          </div>

          {/* CTA + countdown */}
          <div style={{ textAlign:'center', animation:'fadeUp 0.5s ease 0.5s both' }}>
            <button className="go-btn" onClick={goNow}
              style={{
                display:'inline-flex', alignItems:'center', gap:10,
                padding:'14px 36px', borderRadius:12, border:'none',
                background:'linear-gradient(135deg,#6366f1,#818cf8)',
                color:'#fff', fontWeight:700, fontSize:15.5,
                cursor:'pointer', boxShadow:'0 4px 18px rgba(99,102,241,0.3)',
                fontFamily:"'Sora',sans-serif", letterSpacing:'-0.2px',
                marginBottom:16,
              }}>
              Go to Dashboard
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
                <path strokeLinecap="round" d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>

            {/* Countdown ring */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10 }}>
              {/* SVG ring */}
              <svg width="28" height="28" viewBox="0 0 28 28" style={{ transform:'rotate(-90deg)', flexShrink:0 }}>
                <circle cx="14" cy="14" r="11" fill="none" stroke="#e5e7eb" strokeWidth="3"/>
                <circle cx="14" cy="14" r="11" fill="none" stroke="#6366f1" strokeWidth="3"
                  strokeDasharray={`${2 * Math.PI * 11}`}
                  strokeDashoffset={`${2 * Math.PI * 11 * (1 - progress / 100)}`}
                  strokeLinecap="round"
                  style={{ transition:'stroke-dashoffset 0.9s linear' }}
                />
              </svg>
              <span style={{ fontSize:13, color:'#9ca3af' }}>
                Redirecting to dashboard in <strong style={{ color:'#6366f1' }}>{countdown}s</strong>
              </span>
            </div>
          </div>

        </div>
      </div>
    </>
  );
};

export default WelcomePage;