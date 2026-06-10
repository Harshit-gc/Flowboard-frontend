import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { workspaceApi } from "../api/workspaceApi";
import { boardApi } from "../api/boardApi";

const WORKSPACE_COLORS = [
  "#4f46e5", "#f59e0b", "#7c3aed", "#ef4444",
  "#0ea5e9", "#10b981", "#f97316", "#8b5cf6",
];

function getColor(name = "") {
  const idx = name.charCodeAt(0) % WORKSPACE_COLORS.length;
  return WORKSPACE_COLORS[idx];
}

// ─── Kanban Board Mockup ────────────────────────────────────────────────────
function KanbanMockup() {
  const cols = [
    {
      title: "To Do",
      dot: "#60a5fa",
      cards: [
        { label: "Custom", labelColor: "#6366f1", avatars: ["#a78bfa", "#60a5fa"] },
        { label: "Custom", labelColor: "#6366f1", avatars: ["#34d399"] },
      ],
    },
    {
      title: "In Progress",
      dot: "#fbbf24",
      cards: [
        { label: "Custom", labelColor: "#6366f1", avatars: ["#f87171", "#60a5fa"], priority: "#fbbf24" },
        { label: "Custom", labelColor: "#f87171", avatars: ["#a78bfa", "#34d399", "#60a5fa"] },
      ],
    },
    {
      title: "Done",
      dot: "#34d399",
      cards: [
        { label: "Custom", labelColor: "#34d399", avatars: ["#f87171"] },
        { label: "Custom", labelColor: "#f87171", avatars: ["#a78bfa"] },
      ],
    },
  ];

  return (
    <div style={{
      background: "#fff",
      borderRadius: 16,
      boxShadow: "0 8px 40px rgba(99,102,241,0.13)",
      padding: "20px 20px 24px",
      width: "100%",
      maxWidth: 480,
    }}>
      {/* Window bar */}
      <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
        {["#f87171", "#fbbf24", "#34d399"].map((c, i) => (
          <div key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
        ))}
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        {cols.map((col) => (
          <div key={col.title} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
            {/* Column header */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
              <span style={{ fontWeight: 700, fontSize: 11, color: "#1e1b4b", fontFamily: "inherit" }}>{col.title}</span>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: col.dot }} />
            </div>
            {col.cards.map((card, ci) => (
              <div key={ci} style={{
                background: "#f8faff",
                border: "1px solid #e8eaf6",
                borderRadius: 8,
                padding: "8px 8px 8px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}>
                {/* Shimmer lines */}
                <div style={{ height: 7, background: "#e2e8f0", borderRadius: 4, width: "85%" }} />
                <div style={{ height: 7, background: "#e2e8f0", borderRadius: 4, width: "65%" }} />
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 2 }}>
                  <span style={{
                    background: card.labelColor + "22",
                    color: card.labelColor,
                    borderRadius: 4,
                    fontSize: 8,
                    fontWeight: 700,
                    padding: "2px 6px",
                  }}>{card.label}</span>
                  <div style={{ display: "flex", gap: -4 }}>
                    {card.priority && (
                      <div style={{ width: 16, height: 16, borderRadius: "50%", background: card.priority, border: "2px solid #fff", marginRight: 2, fontSize: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>⚡</div>
                    )}
                    {card.avatars.map((av, ai) => (
                      <div key={ai} style={{
                        width: 16, height: 16, borderRadius: "50%",
                        background: av,
                        border: "2px solid #fff",
                        marginLeft: ai === 0 ? 0 : -5,
                      }} />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Workspace Card ─────────────────────────────────────────────────────────
function WorkspaceCard({ workspace, onView }) {
  const color = getColor(workspace.name);
  const letter = workspace.name?.charAt(0)?.toUpperCase() || "W";
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #e8eaf6",
      borderRadius: 14,
      padding: "20px 20px 16px",
      display: "flex",
      flexDirection: "column",
      gap: 0,
      boxShadow: "0 2px 8px rgba(99,102,241,0.05)",
      transition: "box-shadow 0.18s, transform 0.18s",
      cursor: "default",
    }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 6px 24px rgba(99,102,241,0.13)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(99,102,241,0.05)"; e.currentTarget.style.transform = "none"; }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 14 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: color,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#fff", fontWeight: 800, fontSize: 18,
          flexShrink: 0,
        }}>{letter}</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#1e1b4b", lineHeight: 1.2 }}>{workspace.name}</div>
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4, lineHeight: 1.5 }}>
            {workspace.description || "A public workspace open to everyone."}
          </div>
        </div>
      </div>
      <div style={{ borderTop: "1px solid #f0f0f7", paddingTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: "#6b7280", display: "flex", alignItems: "center", gap: 5 }}>
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#9ca3af" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-5-3.5M9 20H4v-2a4 4 0 015-3.5m0 0a4 4 0 118 0m-8 0A4 4 0 019 11a4 4 0 014 4" /></svg>
          {workspace.memberCount ?? workspace.members ?? "—"} members
        </span>
        <span style={{ fontSize: 12, color: "#22c55e", display: "flex", alignItems: "center", gap: 4, fontWeight: 600 }}>
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#22c55e" strokeWidth="2.5"><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" strokeLinejoin="round" d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20" /></svg>
          Public
        </span>
      </div>
      <button
        onClick={() => onView(workspace)}
        style={{
          width: "100%", padding: "9px 0",
          border: "1.5px solid #e0e0f0", borderRadius: 8,
          background: "#fff", color: "#4f46e5",
          fontWeight: 600, fontSize: 13, cursor: "pointer",
          transition: "background 0.15s, color 0.15s",
        }}
        onMouseEnter={e => { e.currentTarget.style.background = "#4f46e5"; e.currentTarget.style.color = "#fff"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#4f46e5"; }}
      >
        View workspace
      </button>
    </div>
  );
}

// ─── Board Card ──────────────────────────────────────────────────────────────
const BOARD_COLORS = ["#4f46e5","#0ea5e9","#10b981","#f59e0b","#ef4444","#8b5cf6","#f97316","#14b8a6"];
function getBoardColor(id) { return BOARD_COLORS[(id || 0) % BOARD_COLORS.length]; }

function BoardCard({ board, index, onView }) {
  const color = getBoardColor(board.boardId || index);
  const letter = board.name?.charAt(0)?.toUpperCase() || "B";
  return (
    <div style={{
      background: "#fff", border: "1px solid #e8eaf6", borderRadius: 14,
      padding: "20px 20px 16px", display: "flex", flexDirection: "column",
      boxShadow: "0 2px 8px rgba(99,102,241,0.05)",
      transition: "box-shadow 0.18s, transform 0.18s", cursor: "default",
    }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 6px 24px rgba(99,102,241,0.13)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(99,102,241,0.05)"; e.currentTarget.style.transform = "none"; }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 14 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10, background: color,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#fff", fontWeight: 800, fontSize: 18, flexShrink: 0,
        }}>{letter}</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#1e1b4b", lineHeight: 1.2 }}>{board.name}</div>
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4, lineHeight: 1.5 }}>
            {board.description || "A public board open to everyone."}
          </div>
        </div>
      </div>
      <div style={{ borderTop: "1px solid #f0f0f7", paddingTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: "#6b7280", display: "flex", alignItems: "center", gap: 5 }}>
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#9ca3af" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2"/><path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18"/>
          </svg>
          Board
        </span>
        <span style={{ fontSize: 12, color: "#22c55e", display: "flex", alignItems: "center", gap: 4, fontWeight: 600 }}>
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#22c55e" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/></svg>
          Public
        </span>
      </div>
      <button onClick={() => onView(board)}
        style={{
          width: "100%", padding: "9px 0", border: "1.5px solid #e0e0f0",
          borderRadius: 8, background: "#fff", color: "#4f46e5",
          fontWeight: 600, fontSize: 13, cursor: "pointer",
          transition: "background 0.15s, color 0.15s",
        }}
        onMouseEnter={e => { e.currentTarget.style.background = "#4f46e5"; e.currentTarget.style.color = "#fff"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#4f46e5"; }}
      >
        View board
      </button>
    </div>
  );
}

// ─── Main HomePage ───────────────────────────────────────────────────────────
export default function HomePage() {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState([]);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [boardsLoading, setBoardsLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    workspaceApi.getPublic()
      .then(res => setWorkspaces(res.data || []))
      .catch(() => setWorkspaces([]))
      .finally(() => setLoading(false));

    boardApi.getPublic()
      .then(res => setBoards(res.data || []))
      .catch(() => setBoards([]))
      .finally(() => setBoardsLoading(false));
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const publicSection = document.getElementById("public-workspaces");
      const boardsSection = document.getElementById("public-boards");
      const aboutSection = document.getElementById("about");
      const scrollY = window.scrollY;

      if (aboutSection && scrollY >= aboutSection.offsetTop - 100) {
        setActiveSection("about");
      } else if (boardsSection && scrollY >= boardsSection.offsetTop - 100) {
        setActiveSection("public-boards");
      } else if (publicSection && scrollY >= publicSection.offsetTop - 100) {
        setActiveSection("public-workspaces");
      } else {
        setActiveSection("home");
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleViewWorkspace = (workspace) => {
    navigate(`/workspace-preview/${workspace.id || workspace.workspaceId}`);
  };

  const handleViewBoard = (board) => {
    navigate(`/board-preview/${board.boardId || board.id}`);
  };

  const displayed = workspaces;
  const displayedBoards = boards;

  return (
    <div style={{ minHeight: "100vh", background: "#f7f8fd", fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }}>

      <style>{`
        @keyframes marquee {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>  

      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <nav style={{
        background: "#fff",
        borderBottom: "1px solid #eee",
        padding: "0 40px",
        height: 60,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => navigate("/")}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: "linear-gradient(135deg,#4f46e5,#7c3aed)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M4 6h16M4 10h10M4 14h16M4 18h10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 17, color: "#1e1b4b", letterSpacing: "-0.3px" }}>Flowboard</span>
        </div>

        {/* Nav Links */}
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <a href="#"
            onClick={() => setActiveSection("home")}
            style={{
              fontSize: 14, fontWeight: 600, textDecoration: "none", paddingBottom: 2,
              color: activeSection === "home" ? "#4f46e5" : "#374151",
              borderBottom: activeSection === "home" ? "2px solid #4f46e5" : "2px solid transparent",
            }}>Home</a>
          <a href="#public-workspaces"
            style={{
              fontSize: 14, fontWeight: 500, textDecoration: "none", paddingBottom: 2,
              color: activeSection === "public-workspaces" ? "#4f46e5" : "#374151",
              borderBottom: activeSection === "public-workspaces" ? "2px solid #4f46e5" : "2px solid transparent",
            }}>Public Workspaces</a>
          <a href="#public-boards"
            style={{
              fontSize: 14, fontWeight: 500, textDecoration: "none", paddingBottom: 2,
              color: activeSection === "public-boards" ? "#4f46e5" : "#374151",
              borderBottom: activeSection === "public-boards" ? "2px solid #4f46e5" : "2px solid transparent",
            }}>Public Boards</a>
          <a href="#about"
            style={{
              fontSize: 14, fontWeight: 500, textDecoration: "none", paddingBottom: 2,
              color: activeSection === "about" ? "#4f46e5" : "#374151",
              borderBottom: activeSection === "about" ? "2px solid #4f46e5" : "2px solid transparent",
            }}>About</a>
        </div>

        {/* Auth */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={() => navigate("/login")}
            style={{
              padding: "8px 20px", border: "1.5px solid #d1d5db",
              borderRadius: 8, background: "#fff", color: "#374151",
              fontWeight: 600, fontSize: 13, cursor: "pointer",
            }}>Log in</button>
          <button
            onClick={() => navigate("/register")}
            style={{
              padding: "8px 20px", border: "none",
              borderRadius: 8, background: "#4f46e5", color: "#fff",
              fontWeight: 600, fontSize: 13, cursor: "pointer",
            }}>Sign up</button>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section style={{
        background: "linear-gradient(120deg,#f7f8fd 60%,#eef0ff 100%)",
        padding: "72px 80px 64px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 48, position: "relative", overflow: "hidden",
      }}>
        {/* Dot pattern left */}
        <div style={{
          position: "absolute", left: 0, top: 0, width: 180, height: "100%",
          backgroundImage: "radial-gradient(#c7d2fe 1.2px, transparent 1.2px)",
          backgroundSize: "18px 18px", opacity: 0.5, pointerEvents: "none",
        }} />
        {/* Blob right */}
        <div style={{
          position: "absolute", right: -60, top: -60, width: 300, height: 300,
          borderRadius: "50%", background: "radial-gradient(circle,#e0e7ff 0%,transparent 70%)",
          pointerEvents: "none",
        }} />

        {/* Left text */}
        <div style={{ maxWidth: 480, position: "relative" }}>
          <h1 style={{ fontSize: 46, fontWeight: 900, color: "#1e1b4b", lineHeight: 1.1, margin: 0 }}>
            Organize. Collaborate.<br />
            <span style={{ color: "#4f46e5" }}>Get things done.</span>
          </h1>
          <p style={{ fontSize: 16, color: "#6b7280", marginTop: 20, lineHeight: 1.7, maxWidth: 380 }}>
            Flowboard is a simple and flexible task management tool for teams to plan, track, and collaborate visually.
          </p>
          <div style={{ display: "flex", gap: 14, marginTop: 32 }}>
            <button
              onClick={() => navigate("/login")}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "12px 24px", background: "#4f46e5", color: "#fff",
                border: "none", borderRadius: 9, fontWeight: 700, fontSize: 14,
                cursor: "pointer", boxShadow: "0 4px 14px rgba(79,70,229,0.35)",
              }}>
              <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
              Log in to access more
            </button>
            <button
              onClick={() => navigate("/register")}
              style={{
                padding: "12px 24px", background: "#fff", color: "#374151",
                border: "1.5px solid #d1d5db", borderRadius: 9,
                fontWeight: 700, fontSize: 14, cursor: "pointer",
              }}>
              Sign up for free
            </button>
          </div>
          <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 16, display: "flex", alignItems: "center", gap: 6 }}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#9ca3af" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
            View and explore public workspaces without an account.
          </p>
        </div>

        {/* Right — Kanban Mockup */}
        <div style={{ flex: "0 0 auto", position: "relative" }}>
          <KanbanMockup />
        </div>
      </section>

      {/* ── Public Workspaces ───────────────────────────────────────────── */}
      <section id="public-workspaces" style={{ padding: "64px 80px 56px" }}>
        {/* Section header */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            width: 44, height: 44, borderRadius: "50%",
            border: "2px solid #4f46e5", display: "inline-flex",
            alignItems: "center", justifyContent: "center", marginBottom: 14,
          }}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20" />
            </svg>
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 800, color: "#1e1b4b", margin: 0 }}>Public Workspaces</h2>
          <p style={{ fontSize: 14, color: "#6b7280", marginTop: 8 }}>Explore workspaces that are open to the public.</p>
        </div>

        {/* Cards grid */}
        {loading ? (
          <div style={{ textAlign: "center", color: "#9ca3af", fontSize: 14, padding: "40px 0" }}>Loading workspaces…</div>
        ) : displayed.length === 0 ? (
          <div style={{ textAlign: "center", color: "#9ca3af", fontSize: 14, padding: "40px 0" }}>
            No public workspaces available yet.
          </div>
        ) : (
          <div style={{ overflow: "hidden", width: "100%", position: "relative" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 80, background: "linear-gradient(to right, #f7f8fd, transparent)", zIndex: 2, pointerEvents: "none" }} />
            <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 80, background: "linear-gradient(to left, #f7f8fd, transparent)", zIndex: 2, pointerEvents: "none" }} />
            <div style={{
              display: "flex", gap: 20,
              animation: "marquee 30s linear infinite",
              width: "max-content",
            }}
              onMouseEnter={e => e.currentTarget.style.animationPlayState = "paused"}
              onMouseLeave={e => e.currentTarget.style.animationPlayState = "running"}
            >
              {[...displayed, ...displayed].map((ws, i) => (
                <div key={i} style={{ width: 260, flexShrink: 0 }}>
                  <WorkspaceCard workspace={ws} index={i} onView={handleViewWorkspace} />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ── Public Boards ───────────────────────────────────────────────── */}
      <section id="public-boards" style={{ padding: "0 80px 56px" }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            width: 44, height: 44, borderRadius: "50%",
            border: "2px solid #4f46e5", display: "inline-flex",
            alignItems: "center", justifyContent: "center", marginBottom: 14,
          }}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2"/><path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18"/>
            </svg>
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 800, color: "#1e1b4b", margin: 0 }}>Public Boards</h2>
          <p style={{ fontSize: 14, color: "#6b7280", marginTop: 8 }}>Explore kanban boards that are open to the public.</p>
        </div>

        {boardsLoading ? (
          <div style={{ textAlign: "center", color: "#9ca3af", fontSize: 14, padding: "40px 0" }}>Loading boards…</div>
        ) : displayedBoards.length === 0 ? (
          <div style={{ textAlign: "center", color: "#9ca3af", fontSize: 14, padding: "40px 0" }}>
            No public boards available yet.
          </div>
        ) : (
          <div style={{ overflow: "hidden", width: "100%", position: "relative" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 80, background: "linear-gradient(to right, #f7f8fd, transparent)", zIndex: 2, pointerEvents: "none" }} />
            <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 80, background: "linear-gradient(to left, #f7f8fd, transparent)", zIndex: 2, pointerEvents: "none" }} />
            <div style={{
              display: "flex", gap: 20,
              animation: "marquee 35s linear infinite",
              width: "max-content",
            }}
              onMouseEnter={e => e.currentTarget.style.animationPlayState = "paused"}
              onMouseLeave={e => e.currentTarget.style.animationPlayState = "running"}
            >
              {[...displayedBoards, ...displayedBoards].map((board, i) => (
                <div key={i} style={{ width: 260, flexShrink: 0 }}>
                  <BoardCard board={board} index={i} onView={handleViewBoard} />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ── CTA Banner ──────────────────────────────────────────────────── */}      <section style={{ padding: "0 80px 64px" }}>
        <div style={{
          background: "linear-gradient(120deg,#eef0ff,#e8e4ff)",
          borderRadius: 16, padding: "36px 48px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 24,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{
              width: 52, height: 52, borderRadius: "50%",
              background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 2px 10px rgba(99,102,241,0.15)",
            }}>
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, color: "#1e1b4b" }}>Want to create your own workspace or board?</div>
              <div style={{ fontSize: 13, color: "#6b7280", marginTop: 3 }}>Sign in to unlock full access and collaborate with your team.</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, flexShrink: 0 }}>
            <button
              onClick={() => navigate("/login")}
              style={{
                padding: "11px 28px", border: "1.5px solid #d1d5db",
                borderRadius: 9, background: "#fff", color: "#374151",
                fontWeight: 700, fontSize: 14, cursor: "pointer",
              }}>Log in</button>
            <button
              onClick={() => navigate("/register")}
              style={{
                padding: "11px 28px", border: "none",
                borderRadius: 9, background: "#4f46e5", color: "#fff",
                fontWeight: 700, fontSize: 14, cursor: "pointer",
                boxShadow: "0 4px 14px rgba(79,70,229,0.3)",
              }}>Sign up</button>
          </div>
        </div>
      </section>

      {/* ── About ──────────────────────────────────────────────────────── */}
      <section id="about" style={{ background: "#f7f8fd", padding: "72px 80px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <div style={{
            width: 48, height: 48, borderRadius: "50%",
            background: "linear-gradient(135deg,#4f46e5,#7c3aed)",
            display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: 16,
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M4 6h16M4 10h10M4 14h16M4 18h10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
            </svg>
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 800, color: "#1e1b4b", margin: "0 0 12px" }}>About Flowboard</h2>
          <p style={{ fontSize: 16, color: "#6b7280", maxWidth: 580, margin: "0 auto", lineHeight: 1.7 }}>
            Flowboard is a modern project management tool built to help teams organize work, track progress,
            and collaborate — all in one place.
          </p>
        </div>
        
        {/* Feature cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 24, marginBottom: 56 }}>
          {[
            {
              icon: (
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2"/><path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18"/>
                </svg>
              ),
              title: "Kanban Boards",
              desc: "Visualize your workflow with drag-and-drop boards. Move cards across lists to track progress at a glance.",
            },
            {
              icon: (
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
                  <path strokeLinecap="round" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                  <path strokeLinecap="round" d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
                </svg>
              ),
              title: "Team Collaboration",
              desc: "Invite teammates, assign roles, add comments and attachments — everything your team needs to stay in sync.",
            },
            {
              icon: (
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/>
                </svg>
              ),
              title: "Public Workspaces",
              desc: "Share your boards with the world. Public workspaces let anyone browse your projects without signing up.",
            },
            {
              icon: (
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
                  <path strokeLinecap="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                </svg>
              ),
              title: "Analytics",
              desc: "Track board activity, monitor card completion rates, and get insights into how your team is performing.",
            },
            {
              icon: (
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
                  <path strokeLinecap="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                </svg>
              ),
              title: "Smart Notifications",
              desc: "Stay on top of deadlines and updates with real-time notifications for everything that matters to you.",
            },
            {
              icon: (
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#4f46e5" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2"/><path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4"/>
                </svg>
              ),
              title: "Secure & Private",
              desc: "Control who sees what with workspace and board-level privacy settings. Your data stays yours.",
            },
          ].map(({ icon, title, desc }) => (
            <div key={title} style={{
              background: "#fff", border: "1px solid #e8eaf6", borderRadius: 14,
              padding: "24px 20px", boxShadow: "0 2px 8px rgba(99,102,241,0.04)",
              transition: "box-shadow 0.18s, transform 0.18s",
            }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 6px 24px rgba(99,102,241,0.1)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 2px 8px rgba(99,102,241,0.04)"; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{
                width: 44, height: 44, borderRadius: 10,
                background: "#eff0fe", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14,
              }}>{icon}</div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "#1e1b4b", marginBottom: 8 }}>{title}</div>
              <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.6 }}>{desc}</div>
            </div>
          ))}
        </div>
        
        {/* Mission statement */}
        <div style={{
          background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
          borderRadius: 18, padding: "40px 48px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          flexWrap: "wrap", gap: 24,
        }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 20, color: "#fff", marginBottom: 8 }}>
              Built for teams of every size
            </div>
            <div style={{ fontSize: 14, color: "rgba(255,255,255,0.75)", maxWidth: 440, lineHeight: 1.6 }}>
              Whether you're a solo developer, a startup, or a large organization —
              Flowboard scales with you. Free to get started, powerful enough to grow with.
            </div>
          </div>
          <button
            onClick={() => navigate("/register")}
            style={{
              padding: "12px 28px", border: "2px solid rgba(255,255,255,0.4)",
              borderRadius: 10, background: "rgba(255,255,255,0.15)",
              color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer",
              backdropFilter: "blur(4px)", whiteSpace: "nowrap",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.25)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.15)"}
          >
            Get started for free →
          </button>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer style={{
        background: "#fff", borderTop: "1px solid #eee",
        padding: "32px 80px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 20,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <div style={{
              width: 24, height: 24, borderRadius: 6,
              background: "linear-gradient(135deg,#4f46e5,#7c3aed)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path d="M4 6h16M4 10h10M4 14h16M4 18h10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
            <span style={{ fontWeight: 800, fontSize: 15, color: "#1e1b4b" }}>Flowboard</span>
          </div>
          <div style={{ fontSize: 12, color: "#9ca3af" }}>© 2024 Flowboard. All rights reserved.</div>
        </div>

        <div style={{ display: "flex", gap: 28 }}>
          {["Features", "Pricing", "Privacy Policy", "Terms of Service"].map(l => (
            <a key={l} href="#" style={{ fontSize: 13, color: "#6b7280", textDecoration: "none", fontWeight: 500 }}>{l}</a>
          ))}
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {/* GitHub */}
          <a href="#" style={{ color: "#6b7280" }}>
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577v-2.165c-3.338.726-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.757-1.333-1.757-1.089-.745.083-.729.083-.729 1.205.085 1.84 1.237 1.84 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.605-2.665-.3-5.467-1.332-5.467-5.93 0-1.31.468-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.3 1.23a11.52 11.52 0 013.003-.404c1.02.005 2.047.138 3.006.404 2.29-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.61-2.807 5.625-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.216.694.825.576C20.565 21.796 24 17.298 24 12c0-6.63-5.37-12-12-12z" /></svg>
          </a>
          {/* Twitter */}
          <a href="#" style={{ color: "#6b7280" }}>
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723 9.99 9.99 0 01-3.127 1.195 4.929 4.929 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.061a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.937 4.937 0 004.604 3.417 9.868 9.868 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.054 0 13.999-7.496 13.999-13.986 0-.209 0-.42-.015-.63a9.936 9.936 0 002.46-2.548l-.047-.02z" /></svg>
          </a>
          {/* LinkedIn */}
          <a href="#" style={{ color: "#6b7280" }}>
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
          </a>
          {/* Email */}
          <a href="#" style={{ color: "#6b7280" }}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </a>
        </div>
      </footer>
    </div>
  );
}