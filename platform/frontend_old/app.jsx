// App root: routing + theme + tweaks integration.
const ACCENT_OPTIONS = {
  "#ededf0": { fg: "#08080a" },  // off-white (default)
  "#ffffff": { fg: "#08080a" },  // pure white
  "#a8a8b2": { fg: "#08080a" },  // muted silver
  "#FF7A45": { fg: "#1a0a04" },  // amber
  "#7CFF6B": { fg: "#0a1a06" },  // emerald
};

const App = () => {
  const [page, setPage] = React.useState("marketing");
  const [tweaks, setTweak] = useTweaks(/*EDITMODE-BEGIN*/{
    "accent": "#ededf0",
    "patternDensity": 0.85,
    "patternSpeed": 1,
    "graph": "force"
  }/*EDITMODE-END*/);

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
    setPage(target);
    window.scrollTo(0, 0);
  };

  // Restore from URL hash
  React.useEffect(() => {
    const h = window.location.hash.replace("#", "");
    if (h) setPage(h);
    const onHash = () => setPage(window.location.hash.replace("#", "") || "marketing");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  React.useEffect(() => {
    if (page) window.history.replaceState(null, "", `#${page}`);
  }, [page]);

  // Background falling pattern (dim, behind product) — except on screens with their own
  const showBgPattern = !["marketing", "wizard", "signup", "login"].includes(page);

  let content;
  if (page === "marketing") content = <Marketing go={go} />;
  else if (page === "signup") content = <Signup go={go} />;
  else if (page === "login") content = <Login go={go} />;
  else if (page === "wizard") content = <Wizard go={go} />;
  else if (page === "conn-setup") content = <ConnectionSetup go={go} />;
  else {
    let inner;
    if (page === "dashboard") inner = <Dashboard go={go} />;
    else if (page === "agent-card") inner = <AgentCardPage go={go} />;
    else if (page === "connect") inner = <Connect go={go} />;
    else if (page === "network") inner = <NetworkPage go={go} />;
    else if (page.startsWith("conn-")) inner = <ConnectionPage go={go} connectionId={page.slice(5)} />;
    else inner = <Dashboard go={go} />;
    content = <ProductShell page={page} go={go}>{inner}</ProductShell>;
  }

  // Toggle a body class so global CSS can drop solid bg when pattern is on
  React.useEffect(() => {
    document.body.classList.toggle("has-pattern", showBgPattern);
  }, [showBgPattern]);

  // Global pattern — covers ALL pages (marketing has its own copy that stacks
  // above this one for hero punch, non-marketing pages get it dimmed via CSS opacity)
  const isMarketing = page === "marketing";

  return (
    <>
      {showBgPattern && !isMarketing && (
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, opacity: 0.55 }}>
          <FallingPattern color={tweaks.accent} backgroundColor="#08080a" density={tweaks.patternDensity} duration={150 / Math.max(0.1, tweaks.patternSpeed)} />
        </div>
      )}
      <div style={{ position: "relative", zIndex: 1 }} data-screen-label={page}>
        {content}
      </div>
      <AgentNetworkTweaks tweaks={tweaks} setTweak={setTweak} />
    </>
  );
};

// Tweaks panel
const AgentNetworkTweaks = ({ tweaks, setTweak }) => {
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
            ["conn-northstar", "Connection"],
            ["network", "Network"],
          ].map(([k, l]) => (
            <button key={k} onClick={() => { window.location.hash = k; }} style={{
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
