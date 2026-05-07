import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, useNavigate, useLocation, useParams, Navigate } from 'react-router-dom';

// Destructure components from window (exposed by other script modules)
const { 
  Marketing, Signup, Login, Wizard, 
  Dashboard, AgentCardPage, Connect, 
  ConnectionSetup, ConnectionPage,
  FallingPattern, Logo, Icon, Button, 
  TweaksPanel, TweakSection, TweakColor, TweakSlider, TweakSelect, useTweaks 
} = window;

// App root: routing + theme + tweaks integration.
const ACCENT_OPTIONS = {
  "#ededf0": { fg: "#08080a" },  // off-white (default)
  "#ffffff": { fg: "#08080a" },  // pure white
  "#a8a8b2": { fg: "#08080a" },  // muted silver
  "#FF7A45": { fg: "#1a0a04" },  // amber
  "#7CFF6B": { fg: "#0a1a06" },  // emerald
};

const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [company, setCompany] = React.useState("");
  const [agentName, setAgentName] = React.useState("");
  
  const [tweaks, setTweak] = useTweaks(/*EDITMODE-BEGIN*/{
    "accent": "#ededf0",
    "patternDensity": 0.85,
    "patternSpeed": 1,
    "graph": "force"
  }/*EDITMODE-END*/);

  const [userProfile, setUserProfile] = React.useState(() => {
    const saved = localStorage.getItem("an_user_profile");
    return saved ? JSON.parse(saved) : null;
  });

  // Fetch real user context when on product screens
  React.useEffect(() => {
    const path = location.pathname;
    if (["/dashboard", "/agent-card", "/connect", "/network"].some(p => path.startsWith(p))) {
      fetch("http://localhost:8000/companies")
        .then(res => res.json())
        .then(data => {
          if (data && data.length > 0) {
            // Pick the latest one for demo
            const latest = data[data.length - 1];
            setUserProfile(latest);
            localStorage.setItem("an_user_profile", JSON.stringify(latest));
          }
        });
    }
  }, [location.pathname]);


  // Apply accent to CSS vars, expose tweaks globally for non-React reads
  React.useEffect(() => {
    const root = document.documentElement;
    const fg = (ACCENT_OPTIONS[tweaks.accent] || ACCENT_OPTIONS["#ededf0"]).fg;
    root.style.setProperty("--accent", tweaks.accent);
    root.style.setProperty("--accent-fg", fg);
    window.__tweaks = tweaks;
    window.dispatchEvent(new Event("__tweaks_changed"));
  }, [tweaks]);

  const go = (target) => {
    if (target.startsWith("conn-")) {
       const connId = target.slice(5);
       if (connId === "setup") navigate("/connections/setup");
       else navigate(`/connections/${connId}`);
    } else {
      navigate(`/${target === "marketing" ? "" : target}`);
    }
    window.scrollTo(0, 0);
  };

  const path = location.pathname.slice(1) || "marketing";
  const showBgPattern = !["", "signup", "login", "wizard"].includes(path);
  const isMarketing = path === "marketing";

  return (
    <>
      {showBgPattern && !isMarketing && (
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, opacity: 0.55 }}>
          <FallingPattern color={tweaks.accent} backgroundColor="#08080a" density={tweaks.patternDensity} duration={150 / Math.max(0.1, tweaks.patternSpeed)} />
        </div>
      )}
      <div style={{ position: "relative", zIndex: 1 }} data-screen-label={path}>
        <Routes>
          <Route path="/" element={<Marketing go={go} />} />
          <Route path="/signup" element={<Signup go={go} company={company} setCompany={setCompany} agentName={agentName} setAgentName={setAgentName} />} />
          <Route path="/login" element={<Login go={go} />} />
          <Route path="/wizard" element={<Wizard go={go} company={company} agentName={agentName} />} />
          <Route path="/connections/setup" element={<ConnectionSetup go={go} user={userProfile} />} />
          
          {/* Product Shell Routes */}
          <Route path="/dashboard" element={<ProductShell page="dashboard" go={go} user={userProfile}><Dashboard go={go} user={userProfile} /></ProductShell>} />
          <Route path="/agent-card" element={<ProductShell page="agent-card" go={go} user={userProfile}><AgentCardPage go={go} user={userProfile} /></ProductShell>} />
          <Route path="/connect" element={<ProductShell page="connect" go={go} user={userProfile}><Connect go={go} user={userProfile} /></ProductShell>} />
          <Route path="/escalations" element={<ProductShell page="escalations" go={go} user={userProfile}><EscalationInbox go={go} user={userProfile} /></ProductShell>} />
          <Route path="/connections/:id" element={<ConnectionWrapper go={go} user={userProfile} />} />
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <AgentNetworkTweaks tweaks={tweaks} setTweak={setTweak} go={go} />
    </>
  );
};

const ConnectionWrapper = ({ go, user }) => {
  const { id } = useParams();
  const { ProductShell, ConnectionPage } = window;
  if (!ProductShell || !ConnectionPage) return null;
  return <ProductShell page={`conn-${id}`} go={go} user={user}><ConnectionPage go={go} connectionId={id} user={user} /></ProductShell>;
};

// Update routing to use the local wrapper if needed, or window version
const App = () => (
  <BrowserRouter>
    <AppContent />
  </BrowserRouter>
);

// Tweaks panel UI
const AgentNetworkTweaks = ({ tweaks, setTweak, go }) => {
  return (
    <TweaksPanel title="Tweaks">
      <TweakSection title="Accent">
        <TweakColor
          label="Accent color"
          value={tweaks.accent}
          onChange={(v) => setTweak("accent", v)}
          options={["#ededf0", "#ffffff", "#a8a8b2", "#FF7A45", "#7CFF6B"]}
        />
      </TweakSection>
      <TweakSection title="Falling pattern">
        <TweakSlider label="Density" min={0.2} max={1.4} step={0.1} value={tweaks.patternDensity} onChange={(v) => setTweak("patternDensity", v)} />
        <TweakSlider label="Speed" min={0.2} max={2.5} step={0.1} value={tweaks.patternSpeed} onChange={(v) => setTweak("patternSpeed", v)} />
      </TweakSection>
      <TweakSection title="Network graph">
        <TweakSelect
          label="Layout"
          value={tweaks.graph}
          onChange={(v) => setTweak("graph", v)}
          options={[
            { value: "force", label: "Force-directed" },
            { value: "radial", label: "Radial constellation" },
            { value: "grid", label: "Grid + orthogonal" },
            { value: "rings", label: "Concentric rings" },
          ]}
        />
      </TweakSection>
      <TweakSection title="Quick links">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {[
            ["marketing", "Marketing"],
            ["signup", "Sign up"],
            ["wizard", "Setup wizard"],
            ["dashboard", "Dashboard"],
            ["agent-card", "Agent Card"],
            ["connect", "Connect"],
            ["conn-setup", "Conn. setup"],
            ["network", "Network"],
          ].map(([k, l]) => (
            <button key={k} onClick={() => go(k)} style={{
              padding: "6px 10px", fontSize: 12, borderRadius: 5,
              border: "1px solid var(--border)", background: "var(--bg-elev)",
              color: "var(--fg)", cursor: "pointer", fontFamily: "inherit",
              textAlign: "left",
            }}>{l}</button>
          ))}
        </div>
      </TweakSection>
    </TweaksPanel>
  );
};

window.App = App;

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
