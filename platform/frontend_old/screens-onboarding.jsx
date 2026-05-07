// Marketing landing, signup, and the 4-step setup wizard (incl. AI onboarding chat).

const Marketing = ({ go }) => {
  return (
    <div style={{ position: "relative", minHeight: "100vh", overflow: "hidden", background: "var(--bg)" }}>
      {/* Falling pattern — covers the entire landing page, fading out as the page progresses */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}>
        <FallingPattern color="var(--accent)" backgroundColor="#08080a" density={1} duration={150} />
        {/* Gradient mask: full opacity at top, fades to nearly invisible by the footer */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, transparent 0%, transparent 25%, color-mix(in oklch, var(--bg) 30%, transparent) 50%, color-mix(in oklch, var(--bg) 65%, transparent) 75%, color-mix(in oklch, var(--bg) 90%, transparent) 92%, var(--bg) 100%)",
          pointerEvents: "none",
        }} />
      </div>

      {/* Top nav */}
      <nav style={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "22px 48px", borderBottom: "1px solid var(--border)" }}>
        <Logo />
        <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 13, color: "var(--fg-dim)" }}>
          <a style={navLink}>Product</a>
          <a style={navLink}>Protocol</a>
          <a style={navLink}>Pricing</a>
          <a style={navLink}>Docs</a>
          <Button variant="ghost" size="sm" onClick={() => go("login")}>Log in</Button>
          <Button size="sm" onClick={() => go("signup")}>Sign up <Icon name="arrow" size={12} /></Button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ position: "relative", zIndex: 2, maxWidth: 1100, margin: "0 auto", padding: "120px 48px 80px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "5px 12px", border: "1px solid var(--border)", borderRadius: 99, background: "var(--bg-elev)", marginBottom: 28, fontSize: 12, color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>
          <StatusDot status="active" size={6} />
          <span>v2.4 — bilateral capability contracts now in GA</span>
        </div>
        <h1 style={{ fontFamily: "var(--font-mono)", fontSize: 84, lineHeight: 0.98, letterSpacing: "-0.05em", fontWeight: 800, margin: 0, textWrap: "balance" }}>
          Your AI agents,<br />connected safely.
        </h1>
        <p style={{ maxWidth: 580, margin: "28px auto 0", fontSize: 17, lineHeight: 1.55, color: "var(--fg-dim)", textWrap: "pretty" }}>
          AgentNetwork enforces agent-to-agent communication via bilateral Capability Contracts. Every message is bound by rules both sides certified — escalations stay human, blocks stay auditable.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 36 }}>
          <Button size="lg" onClick={() => go("signup")}>Start building <Icon name="arrow" size={14} /></Button>
          <Button size="lg" variant="outline" onClick={() => go("login")}>View demo</Button>
        </div>
        <div style={{ marginTop: 64, fontSize: 11, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.1em" }}>Used in production by</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 56, marginTop: 18, opacity: 0.5, fontSize: 14, fontFamily: "var(--font-mono)", color: "var(--fg-dim)" }}>
          <span>NORTHSTAR</span><span>KESTREL_MFG</span><span>IRONWOOD</span><span>VERDANT.CO</span><span>MERIDIAN</span>
        </div>
      </section>

      {/* How it works */}
      <section style={{ position: "relative", zIndex: 2, maxWidth: 1200, margin: "0 auto", padding: "80px 48px", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 0, border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", background: "var(--bg-elev)" }}>
          {[
            { n: "01", t: "Onboard", d: "AI interview maps your agent's capabilities, thresholds, and exclusions into a signed Agent Card." },
            { n: "02", t: "Connect", d: "Invite another company. Both sides negotiate a shared contract — without ever revealing their own thresholds." },
            { n: "03", t: "Enforce", d: "Every message is checked against the contract. Within bounds: forwarded. Over the line: escalated to a human." },
          ].map((s, i) => (
            <div key={s.n} style={{ padding: "44px 36px", borderRight: i < 2 ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", letterSpacing: "0.12em" }}>{s.n}</div>
              <h3 style={{ fontSize: 22, fontWeight: 500, margin: "16px 0 12px", letterSpacing: "-0.02em" }}>{s.t}</h3>
              <p style={{ fontSize: 14, lineHeight: 1.55, color: "var(--fg-dim)", margin: 0 }}>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features grid */}
      <section style={{ position: "relative", zIndex: 2, maxWidth: 1200, margin: "0 auto", padding: "60px 48px 120px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1, background: "var(--border)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
          {[
            { t: "Bilateral contracts", d: "Both sides agree on thresholds. Both sides sign. The contract is the only law on the wire." },
            { t: "Capability privacy", d: "We never leak the other side's positions. Conflicts resolve through anonymous convergence." },
            { t: "Certification pipeline", d: "Every contract is fuzz-tested with 12+ generated cases before activation. No connection goes live unverified." },
            { t: "Escalation inbox", d: "Held messages surface to your team — approve, reject, modify, or respond directly." },
          ].map((f) => (
            <div key={f.t} style={{ background: "var(--bg)", padding: 32 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)" }} />
                <h3 style={{ fontSize: 15, fontWeight: 500, margin: 0, letterSpacing: "-0.005em" }}>{f.t}</h3>
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.55, color: "var(--fg-dim)", margin: 0 }}>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ position: "relative", zIndex: 2, padding: "32px 48px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>
        <span>© 2026 AgentNetwork, Inc.</span>
        <span>SOC 2 Type II · ISO 27001 · v2.4.1</span>
      </footer>
    </div>
  );
};
const navLink = { color: "var(--fg-dim)", textDecoration: "none", cursor: "pointer" };

// ─────────────────────────────────────────────────────────────────────────────
// Signup
const Signup = ({ go }) => {
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [pw, setPw] = React.useState("");
  return (
    <AuthShell title="Create your account" sub="Step 0 of onboarding. ~5 minutes to your first connection.">
      <Field label="Company name"><Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Logistics" /></Field>
      <Field label="Work email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@acmeco.com" /></Field>
      <Field label="Password"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••••" /></Field>
      <Button size="lg" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={() => go("wizard")}>Create account <Icon name="arrow" size={14} /></Button>
      <div style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "var(--fg-dim)" }}>
        Already on AgentNetwork? <a onClick={() => go("login")} style={{ color: "var(--accent)", cursor: "pointer", textDecoration: "none" }}>Log in</a>
      </div>
    </AuthShell>
  );
};

const Login = ({ go }) => (
  <AuthShell title="Welcome back" sub="Sign in to continue to your network.">
    <Field label="Work email"><Input placeholder="you@acmeco.com" /></Field>
    <Field label="Password"><Input type="password" placeholder="••••••••••" /></Field>
    <Button size="lg" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={() => go("dashboard")}>Sign in <Icon name="arrow" size={14} /></Button>
    <div style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "var(--fg-dim)" }}>
      New here? <a onClick={() => go("signup")} style={{ color: "var(--accent)", cursor: "pointer", textDecoration: "none" }}>Create an account</a>
    </div>
  </AuthShell>
);

const AuthShell = ({ title, sub, children }) => (
  <div style={{ position: "relative", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
    <div style={{ position: "relative", width: 420, padding: "48px 0" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 36 }}><Logo size={26} /></div>
      <Card padding={36} style={{ background: "color-mix(in oklch, var(--bg-elev) 80%, transparent)", backdropFilter: "blur(8px)" }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em" }}>{title}</h1>
        <p style={{ margin: "6px 0 28px", color: "var(--fg-dim)", fontSize: 13 }}>{sub}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>{children}</div>
      </Card>
    </div>
  </div>
);

const Field = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <label style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)" }}>{label}</label>
    {children}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Wizard shell
const Wizard = ({ go }) => {
  const [step, setStep] = React.useState(1);
  const [endpoint, setEndpoint] = React.useState("https://agent.acmeco.com/api");
  const [category, setCategory] = React.useState("Logistics");

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <WizardProgress step={step} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0 }}>
        {step === 1 && <WizardStep1 endpoint={endpoint} setEndpoint={setEndpoint} category={category} setCategory={setCategory} onNext={() => setStep(2)} />}
        {step === 2 && <WizardStep2 category={category} onNext={() => setStep(3)} />}
        {step === 3 && <WizardStep3 onBack={() => setStep(2)} onNext={() => setStep(4)} />}
        {step === 4 && <WizardStep4 go={go} />}
      </div>
    </div>
  );
};

const WizardProgress = ({ step }) => {
  const steps = ["Endpoint", "Conversation", "Review", "Done"];
  return (
    <div style={{ borderBottom: "1px solid var(--border)", padding: "16px 48px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "color-mix(in oklch, var(--bg) 85%, transparent)", backdropFilter: "blur(10px)" }}>
      <Logo size={20} />
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {steps.map((s, i) => {
          const n = i + 1;
          const done = n < step;
          const active = n === step;
          return (
            <React.Fragment key={s}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, opacity: done || active ? 1 : 0.4 }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", border: `1px solid ${active ? "var(--accent)" : done ? "var(--accent)" : "var(--border)"}`, background: done ? "var(--accent)" : "transparent", color: done ? "var(--accent-fg)" : active ? "var(--accent)" : "var(--fg-dim)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontFamily: "var(--font-mono)", fontWeight: 600 }}>
                  {done ? "✓" : n}
                </div>
                <span style={{ fontSize: 12, color: active ? "var(--fg)" : "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s}</span>
              </div>
              {i < 3 && <div style={{ width: 28, height: 1, background: "var(--border)" }} />}
            </React.Fragment>
          );
        })}
      </div>
      <div style={{ width: 140, fontSize: 12, color: "var(--fg-dim)", textAlign: "right", fontFamily: "var(--font-mono)" }}>{MOCK.COMPANY.name}</div>
    </div>
  );
};

const WizardStep1 = ({ endpoint, setEndpoint, category, setCategory, onNext }) => {
  const cats = ["E-commerce", "Logistics", "Procurement", "Manufacturing", "Retail", "Other"];
  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 48 }}>
      <div style={{ width: 560 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", letterSpacing: "0.12em" }}>STEP 01</div>
        <h1 style={{ fontSize: 32, fontWeight: 500, letterSpacing: "-0.025em", margin: "10px 0 14px" }}>Where is your agent reachable?</h1>
        <p style={{ color: "var(--fg-dim)", margin: "0 0 32px", fontSize: 14, lineHeight: 1.55 }}>
          Provide the HTTPS endpoint where your agent listens for messages. We'll use this to verify reachability and to route certified traffic from your future partners.
        </p>
        <Field label="Agent endpoint">
          <Input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} mono autoFocus />
        </Field>
        <div style={{ marginTop: 24 }}>
          <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 10 }}>Category</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {cats.map((c) => (
              <button key={c} onClick={() => setCategory(c)}
                style={{
                  padding: "7px 14px", fontSize: 13, borderRadius: 99,
                  border: `1px solid ${category === c ? "var(--accent)" : "var(--border)"}`,
                  background: category === c ? "color-mix(in oklch, var(--accent) 15%, transparent)" : "transparent",
                  color: category === c ? "var(--accent)" : "var(--fg-dim)",
                  cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s ease",
                }}>{c}</button>
            ))}
          </div>
          <p style={{ fontSize: 12, color: "var(--fg-dim)", marginTop: 12, lineHeight: 1.5 }}>
            We'll prime the next step's questions for <Mono style={{ color: "var(--fg)" }}>{category.toLowerCase()}</Mono> agents.
          </p>
        </div>
        <div style={{ marginTop: 36, display: "flex", justifyContent: "flex-end" }}>
          <Button size="lg" onClick={onNext} disabled={!endpoint}>Continue <Icon name="arrow" size={14} /></Button>
        </div>
      </div>
    </div>
  );
};

// ─── Step 2: Onboarding chat (full screen)
const ONBOARD_SCRIPT = [
  { ai: "Welcome. I'm going to interview your agent for the next ~3 minutes to build its Agent Card. First — in one sentence, what does your agent do for your company?", chips: ["Coordinates inbound orders + shipments", "Manages procurement requests", "Handles inventory + restock cycles"] },
  { ai: "Got it. Let's enumerate capabilities. Which of these does your agent expose? Pick the ones that apply, or type your own.", chips: ["approve_order", "inventory_check", "shipment_coordination", "order_quoting"] },
  { ai: "Good. For `approve_order` — what dollar threshold should it auto-approve up to? Above that we'll escalate to a human.", chips: ["$10,000", "$25,000", "$50,000"] },
  { ai: "And what should it never approve, regardless of amount?", chips: ["Hazardous materials", "International shipments", "Refrigerated freight"] },
  { ai: "For `inventory_check` — should the agent ever return SKU-level cost data to a partner, or aggregate counts only?", chips: ["Aggregate counts only", "Counts + costs", "Counts only, no costs"] },
  { ai: "For `shipment_coordination` — escalation threshold by weight or by declared value?", chips: ["> 5,000 lbs OR > $25,000 value", "> 10,000 lbs only", "Always escalate"] },
  { ai: "Last one. Who should receive escalations day-to-day?", chips: ["ops@acmeco.com", "procurement@acmeco.com", "Set up later"] },
  { ai: "Perfect. I've drafted your Agent Card with 4 capabilities, 3 thresholds, and 4 hard exclusions. Ready to review?", chips: ["Review the card →"] },
];

const WizardStep2 = ({ onNext }) => {
  const [history, setHistory] = React.useState([{ from: "ai", text: ONBOARD_SCRIPT[0].ai }]);
  const [idx, setIdx] = React.useState(0);
  const [draft, setDraft] = React.useState("");
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 1e9, behavior: "smooth" });
  }, [history]);

  const send = (text) => {
    if (!text.trim()) return;
    const next = idx + 1;
    setHistory((h) => [...h, { from: "user", text }]);
    setDraft("");
    if (next >= ONBOARD_SCRIPT.length) {
      setTimeout(onNext, 600);
      return;
    }
    setTimeout(() => {
      setHistory((h) => [...h, { from: "ai", typing: true }]);
      setTimeout(() => {
        setHistory((h) => [...h.filter((m) => !m.typing), { from: "ai", text: ONBOARD_SCRIPT[next].ai }]);
        setIdx(next);
      }, 700);
    }, 350);
  };

  const currentChips = ONBOARD_SCRIPT[idx]?.chips || [];

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden", minHeight: 0 }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.18, pointerEvents: "none" }}>
        <FallingPattern density={0.4} speed={0.5} accent="var(--accent)" />
      </div>

      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "48px 0", position: "relative", zIndex: 1, minHeight: 0 }}>
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "0 32px", display: "flex", flexDirection: "column", gap: 18 }}>
          {history.map((m, i) => (
            <ChatMsg key={i} from={m.from} typing={m.typing}>{m.text}</ChatMsg>
          ))}
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--border)", padding: "16px 32px 22px", background: "color-mix(in oklch, var(--bg) 90%, transparent)", backdropFilter: "blur(8px)", position: "relative", zIndex: 1, flexShrink: 0 }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          {currentChips.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {currentChips.map((c) => (
                <button key={c} onClick={() => send(c)} style={{
                  padding: "7px 13px", fontSize: 13, borderRadius: 99,
                  border: "1px solid var(--border)", background: "var(--bg-elev)",
                  color: "var(--fg)", cursor: "pointer", fontFamily: "inherit",
                  transition: "all 0.15s ease",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--fg)"; }}
                >{c}</button>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 10 }}>
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send(draft)}
              placeholder="Type your answer, or pick a chip above…"
              autoFocus
            />
            <Button onClick={() => send(draft)} disabled={!draft.trim()}><Icon name="send" size={14} /></Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ChatMsg = ({ from, children, typing }) => {
  if (typing) {
    return (
      <div style={{ display: "flex", gap: 12, alignSelf: "flex-start", maxWidth: "85%" }}>
        <Avatar from={from} />
        <div style={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", display: "flex", gap: 4 }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--fg-dim)", animation: `dot 1.2s ${i * 0.15}s infinite` }} />
          ))}
        </div>
      </div>
    );
  }
  if (from === "ai") {
    return (
      <div style={{ display: "flex", gap: 12, alignSelf: "flex-start", maxWidth: "85%" }}>
        <Avatar from="ai" />
        <div style={{ background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 16px", color: "var(--fg)", fontSize: 14, lineHeight: 1.55, textWrap: "pretty" }}>
          {children}
        </div>
      </div>
    );
  }
  return (
    <div style={{ alignSelf: "flex-end", maxWidth: "75%", background: "color-mix(in oklch, var(--accent) 18%, transparent)", border: "1px solid color-mix(in oklch, var(--accent) 40%, transparent)", borderRadius: 10, padding: "10px 14px", color: "var(--fg)", fontSize: 14, lineHeight: 1.5 }}>
      {children}
    </div>
  );
};

const Avatar = ({ from }) => (
  <div style={{
    width: 28, height: 28, borderRadius: 6, flexShrink: 0,
    background: from === "ai" ? "var(--bg)" : "var(--accent)",
    border: from === "ai" ? "1px solid var(--border)" : "none",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600,
    color: from === "ai" ? "var(--accent)" : "var(--accent-fg)",
  }}>{from === "ai" ? "AN" : "YOU"}</div>
);

// ─── Step 3: Review agent card
const WizardStep3 = ({ onNext }) => {
  const [view, setView] = React.useState("simple");
  const [requesting, setRequesting] = React.useState(false);
  const [changeText, setChangeText] = React.useState("");

  return (
    <div style={{ flex: 1, overflow: "auto" }}>
      <div style={{ maxWidth: 880, margin: "0 auto", padding: "48px 32px" }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", letterSpacing: "0.12em" }}>STEP 03</div>
        <h1 style={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.025em", margin: "10px 0 8px" }}>Review your Agent Card</h1>
        <p style={{ color: "var(--fg-dim)", margin: "0 0 28px", fontSize: 14, lineHeight: 1.55 }}>
          This is the document partners will negotiate against. You can keep editing it through conversation, or commit and connect.
        </p>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <Tabs tabs={[{ value: "simple", label: "Simple" }, { value: "dev", label: "Developer" }]} value={view} onChange={setView} />
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="outline" size="sm" icon={<Icon name="edit" size={12} />} onClick={() => setRequesting(true)}>Request changes</Button>
            {view === "dev" && <Button variant="outline" size="sm" icon={<Icon name="copy" size={12} />}>Copy JSON</Button>}
          </div>
        </div>

        {view === "simple" ? <AgentCardSimple /> : <AgentCardDev />}

        {requesting && (
          <Card style={{ marginTop: 20, background: "rgba(28, 28, 32, 0.85)", borderColor: "var(--border-strong)" }}>
            <div style={{ fontSize: 13, marginBottom: 10, color: "var(--fg)" }}>Describe what to change. The AI will resume the conversation to revise.</div>
            <textarea
              value={changeText} onChange={(e) => setChangeText(e.target.value)}
              placeholder="e.g. Lower the approve_order threshold to $8,000 and add a 10% discount cap on quotes."
              style={{ width: "100%", minHeight: 80, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 6, padding: 12, color: "var(--fg)", fontFamily: "inherit", fontSize: 13, outline: "none", resize: "vertical" }}
            />
            <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <Button variant="ghost" size="sm" onClick={() => setRequesting(false)}>Cancel</Button>
              <Button size="sm" onClick={() => setRequesting(false)}>Send to AI <Icon name="send" size={12} /></Button>
            </div>
          </Card>
        )}

        <div style={{ marginTop: 32, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 12, color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>
            Will be signed with <Mono style={{ color: "var(--accent)" }}>ed25519</Mono> on confirmation
          </div>
          <Button size="lg" onClick={onNext}>Confirm Agent Card <Icon name="check" size={14} /></Button>
        </div>
      </div>
    </div>
  );
};

const AgentCardSimple = () => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
    {MOCK.AGENT_CARD_SIMPLE.map((c) => (
      <Card key={c.name} hover>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <Mono style={{ color: "var(--fg)", fontSize: 13, fontWeight: 500 }}>{c.name}</Mono>
          <Badge tone={c.sensitivity === "Low" ? "success" : c.sensitivity === "Medium" ? "warn" : "danger"}>{c.sensitivity}</Badge>
        </div>
        <div style={{ fontSize: 13, color: "var(--fg-dim)", lineHeight: 1.55, marginBottom: 14 }}>{c.summary}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12 }}>
          <KV label="Threshold">{c.threshold}</KV>
          <KV label="Excludes">{c.exclusions.join(", ")}</KV>
        </div>
      </Card>
    ))}
  </div>
);

const KV = ({ label, children }) => (
  <div style={{ display: "flex", gap: 8 }}>
    <span style={{ minWidth: 78, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", fontSize: 10, letterSpacing: "0.06em", paddingTop: 2 }}>{label}</span>
    <span style={{ color: "var(--fg)", flex: 1, lineHeight: 1.5 }}>{children}</span>
  </div>
);

const AgentCardDev = () => (
  <Card padding={0} style={{ overflow: "hidden", background: "var(--bg)" }}>
    <pre style={{ margin: 0, padding: 24, fontSize: 12.5, lineHeight: 1.6, fontFamily: "var(--font-mono)", color: "var(--fg)", overflow: "auto" }}>
{JSON.stringify(MOCK.AGENT_CARD_JSON, null, 2)}
    </pre>
  </Card>
);

// ─── Step 4: Done
const WizardStep4 = ({ go }) => {
  const [copied, setCopied] = React.useState(false);
  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.5 }}>
        <FallingPattern density={0.8} speed={1.2} accent="var(--accent)" />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 50%, transparent 0%, var(--bg) 75%)" }} />
      </div>
      <div style={{ position: "relative", zIndex: 1, textAlign: "center", maxWidth: 540 }}>
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: 12, background: "color-mix(in oklch, var(--accent) 12%, transparent)", border: "1px solid color-mix(in oklch, var(--accent) 30%, transparent)", color: "var(--accent)", marginBottom: 24 }}>
          <Icon name="check" size={28} />
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 500, letterSpacing: "-0.025em", margin: 0 }}>Your Agent Card is live<br />on AgentNetwork.</h1>
        <p style={{ color: "var(--fg-dim)", margin: "16px 0 36px", fontSize: 15, lineHeight: 1.55 }}>
          Now connect to a partner. Either send an invite, or paste a code you've received.
        </p>
        <Card padding={20} style={{ textAlign: "left", marginBottom: 24 }}>
          <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 8 }}>Your invite code</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <Mono style={{ fontSize: 18, color: "var(--fg)", letterSpacing: "0.05em" }}>{MOCK.COMPANY.inviteCode}</Mono>
            <Button variant="outline" size="sm" icon={<Icon name="copy" size={12} />} onClick={() => { navigator.clipboard?.writeText(MOCK.COMPANY.inviteCode); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy"}</Button>
          </div>
        </Card>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <Button size="lg" onClick={() => go("connect")}>Connect to a company <Icon name="arrow" size={14} /></Button>
          <Button size="lg" variant="outline" onClick={() => go("dashboard")}>Go to dashboard</Button>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { Marketing, Signup, Login, Wizard });
