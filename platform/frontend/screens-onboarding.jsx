import React from 'react';

const { Button, StatusDot, Badge, Card, Stat, Input, Tabs, Logo, Icon, Mono, Field, ChatMsg, Avatar, AgentCardSimple, AgentCardDev, KV, FallingPattern } = window;

// Marketing landing, signup, and the 4-step setup wizard (incl. AI onboarding chat).

const Marketing = ({ go }) => {
  return (
    <div style={{ position: "relative", minHeight: "100vh", overflow: "hidden", background: "var(--bg)" }}>
      {/* Falling pattern — covers the entire landing page, fading out as the page progresses */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.25, pointerEvents: "none", zIndex: 0 }}>
        <FallingPattern color="var(--accent)" backgroundColor="var(--bg)" density={0.8} duration={120} />
      </div>

      {/* Main hero content */}
      <div style={{ position: "relative", zIndex: 1, padding: "80px 48px", textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 32 }}><Logo size={32} /></div>
        <h1 style={{ fontSize: 64, fontWeight: 500, letterSpacing: "-0.04em", margin: "0 auto 24px", maxWidth: 840, lineHeight: 1.05 }}>
          The secure protocol for <br />
          <span style={{ color: "var(--accent)" }}>AI agents to collaborate.</span>
        </h1>
        <p style={{ fontSize: 18, color: "var(--fg-dim)", maxWidth: 580, margin: "0 auto 48px", lineHeight: 1.6 }}>
          Define boundaries, certify capabilities, and connect your company’s AI agents to the world without compromising safety.
        </p>
        <div style={{ display: "flex", gap: 16, justifyContent: "center" }}>
          <Button size="lg" onClick={() => go("signup")}>Start building <Icon name="arrow" size={14} /></Button>
          <Button size="lg" variant="outline" onClick={() => go("login")}>Sign in</Button>
        </div>

        {/* Partners marquee / names */}
        <div style={{ display: "flex", justifyContent: "center", gap: 56, marginTop: 110, opacity: 0.5, fontSize: 14, fontFamily: "var(--font-mono)", color: "var(--fg-dim)" }}>
          <span>NORTHSTAR</span><span>KESTREL_MFG</span><span>IRONWOOD</span><span>VERDANT.CO</span><span>MERIDIAN</span>
        </div>
      </div>

      <footer style={{ position: "absolute", bottom: 0, width: "100%", padding: "24px 48px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--fg-dim)" }}>
        <span>© 2026 AgentNetwork, Inc.</span>
        <span>SOC 2 Type II · ISO 27001 · v2.4.1</span>
      </footer>
    </div>
  );
};

// Signup
const Signup = ({ go, company, setCompany, agentName, setAgentName }) => {
  const [email, setEmail] = React.useState("");
  const [pw, setPw] = React.useState("");

  const handleSignup = () => {
    localStorage.setItem("an_company", company);
    localStorage.setItem("an_agent_name", agentName);
    go("wizard");
  };

  return (
    <AuthShell title="Create your account" sub="Step 0 of onboarding. ~5 minutes to your first connection.">
      <Field label="Company name"><Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Logistics" /></Field>
      <Field label="Agent name"><Input value={agentName} onChange={(e) => setAgentName(e.target.value)} placeholder="Logistics Agent" /></Field>
      <Field label="Work email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@acmeco.com" /></Field>
      <Field label="Password"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••••" /></Field>
      <Button size="lg" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={handleSignup}>Create account <Icon name="arrow" size={14} /></Button>
      <div style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "var(--fg-dim)" }}>
        Already on AgentNetwork? <a onClick={() => go("login")} style={{ color: "var(--accent)", cursor: "pointer", textDecoration: "none" }}>Log in</a>
      </div>
    </AuthShell>
  );
};

// Login
const Login = ({ go }) => {
  const [email, setEmail] = React.useState("");
  const [pw, setPw] = React.useState("");
  return (
    <AuthShell title="Sign in" sub="Welcome back to the protocol.">
      <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@acmeco.com" /></Field>
      <Field label="Password"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••••" /></Field>
      <Button size="lg" style={{ width: "100%", justifyContent: "center", marginTop: 8 }} onClick={() => go("dashboard")}>Sign in <Icon name="arrow" size={14} /></Button>
      <div style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "var(--fg-dim)" }}>
        New to the network? <a onClick={() => go("signup")} style={{ color: "var(--accent)", cursor: "pointer", textDecoration: "none" }}>Create an account</a>
      </div>
    </AuthShell>
  );
};

const AuthShell = ({ title, sub, children }) => (
  <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", position: "relative" }}>
    <div style={{ position: "absolute", inset: 0, opacity: 0.1, pointerEvents: "none" }}>
      <FallingPattern color="var(--accent)" backgroundColor="var(--bg)" density={0.4} />
    </div>
    <div style={{ width: 380, position: "relative", zIndex: 1 }}>
      <Card padding={40}>
        <div style={{ marginBottom: 32, textAlign: "center" }}><Logo size={24} /></div>
        <h1 style={{ margin: "0 0 10px", fontSize: 24, fontWeight: 500, letterSpacing: "-0.02em" }}>{title}</h1>
        <p style={{ margin: "6px 0 28px", color: "var(--fg-dim)", fontSize: 13 }}>{sub}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>{children}</div>
      </Card>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Wizard shell

const Wizard = ({ go, company, agentName }) => {
  const [step, setStep] = React.useState(1);
  const [endpoint, setEndpoint] = React.useState("https://agent.acmeco.com/api");
  const [sessionId, setSessionId] = React.useState(null);
  const [extracted, setExtracted] = React.useState(null);
  const [starting, setStarting] = React.useState(false);

  const startOnboarding = async () => {
    setStarting(true);
    try {
      const res = await fetch("http://localhost:8000/onboarding/start", { method: "POST" });
      const data = await res.json();
      if (data.session_id) {
        setSessionId(data.session_id);
        setStep(2);
      } else {
        throw new Error("No session_id returned");
      }
    } catch (err) {
      console.error("Failed to start onboarding:", err);
      setStep(2);
    } finally {
      setStarting(false);
    }
  };

  const confirmOnboarding = async () => {
    try {
      const res = await fetch("http://localhost:8000/onboarding/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId })
      });
      if (res.ok) setStep(4);
    } catch (err) {
      console.error("Confirm error:", err);
      setStep(4);
    }
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden", background: "var(--bg)", position: "relative" }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.15, pointerEvents: "none", zIndex: 0 }}>
        <FallingPattern color="var(--accent)" backgroundColor="var(--bg)" density={0.5} duration={180} />
      </div>

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", height: "100%" }}>
        <WizardProgress step={step} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0 }}>
          {step === 1 && <WizardStep1 endpoint={endpoint} setEndpoint={setEndpoint} onNext={startOnboarding} loading={starting} />}
          {step === 2 && <WizardStep2 sessionId={sessionId} endpoint={endpoint} company={company} agentName={agentName} onNext={(ext) => { setExtracted(ext); setStep(3); }} />}
          {step === 3 && <WizardStep3 extracted={extracted} onBack={() => setStep(2)} onNext={confirmOnboarding} />}
          {step === 4 && <WizardStep4 go={go} />}
        </div>
      </div>
    </div>
  );
};

const WizardProgress = ({ step }) => {
  const steps = ["Endpoint", "Conversation", "Review", "Done"];
  return (
    <div style={{ borderBottom: "1px solid var(--border)", padding: "16px 48px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(8, 8, 10, 0.8)", backdropFilter: "blur(12px)" }}>
      <Logo size={20} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, justifyContent: "center" }}>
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
      <div style={{ width: 40 }} />
    </div>
  );
};

const WizardStep1 = ({ endpoint, setEndpoint, onNext, loading }) => {
  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 48 }}>
      <div style={{ width: 560 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", letterSpacing: "0.12em" }}>STEP 01</div>
        <h1 style={{ fontSize: 32, fontWeight: 500, letterSpacing: "-0.025em", margin: "10px 0 14px" }}>Where is your agent reachable?</h1>
        <p style={{ color: "var(--fg-dim)", margin: "0 0 32px", fontSize: 14, lineHeight: 1.55 }}>
          Provide the technical entry point for your agent. We’ll verify reachability and to route certified traffic from your future partners.
        </p>

        <Field label="Agent endpoint">
          <Input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} mono autoFocus />
        </Field>

        <div style={{ marginTop: 36, display: "flex", justifyContent: "flex-end" }}>
          <Button size="lg" onClick={onNext} disabled={!endpoint || loading}>
            {loading ? "Verifying..." : "Continue"} <Icon name="arrow" size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
};

// ─── Step 2: Onboarding chat
const WizardStep2 = ({ sessionId, endpoint, company, agentName, onNext }) => {
  const [history, setHistory] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [draft, setDraft] = React.useState("");
  const scrollRef = React.useRef(null);
  const [phase, setPhase] = React.useState("INTRO");
  const [lastExtracted, setLastExtracted] = React.useState(null);
  const [currentChips, setCurrentChips] = React.useState([]);
  const [suggestedCaps, setSuggestedCaps] = React.useState([]);
  const [selectedItems, setSelectedItems] = React.useState([]);

  React.useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }
    
    const initMsg = `Welcome me to AgentNetwork and ask which industry sector our agent belongs to (e.g., E-commerce, Logistics, Retail). Please do not mention any names or technical details yet.`;
    send(initMsg, true);
  }, [sessionId]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 1e9, behavior: "smooth" });
  }, [history]);

  const send = async (text, hidden = false) => {
    const combinedText = hidden ? text : [selectedItems.join(", "), text].filter(Boolean).join(". ");
    if (!combinedText.trim()) return;
    
    if (!hidden) setHistory((h) => [...h, { from: "user", text: combinedText }]);
    setDraft("");
    setSelectedItems([]);
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/onboarding/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, message: combinedText })
      });
      const data = await res.json();
      
      setHistory((h) => [...h, { 
        from: "ai", text: data.reply, phase: data.phase,
        suggestions: data.suggested_capabilities, responses: data.suggested_responses, extracted: data.extracted
      }]);
      setPhase(data.phase);
      setCurrentChips(data.suggested_chips || []);
      setSuggestedCaps(data.suggested_capabilities || []);
      if (data.extracted) setLastExtracted(data.extracted);

      if (data.phase === "COMPLETE") {
        setTimeout(() => onNext(data.extracted), 1500);
      }
    } catch (err) {
      console.error("Chat error:", err);
      setHistory((h) => [...h, { from: "ai", text: "Sorry, I'm having trouble connecting to the brain." }]);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelection = (item) => {
    setSelectedItems((prev) => prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]);
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden", minHeight: 0 }}>
      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "48px 0", position: "relative", zIndex: 1, minHeight: 0 }}>
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "0 32px", display: "flex", flexDirection: "column", gap: 18 }}>
          {history.map((m, i) => (
            <React.Fragment key={i}>
              <ChatMsg from={m.from} typing={m.typing}>{m.text}</ChatMsg>
              {m.from === "ai" && m.phase === "CONFIRMATION" && i === history.length - 1 && m.extracted && (
                <div style={{ marginLeft: 40, marginTop: 12, marginBottom: 24, maxWidth: 640 }}>
                  <AgentCardSimple data={m.extracted} />
                  <div style={{ marginTop: 16, fontSize: 12, color: "var(--fg-dim)", fontStyle: "italic" }}>
                    This is a preview of your official Agent Card. You can ask me to change any details above, or confirm if it looks good.
                  </div>
                </div>
              )}
              {m.from === "ai" && m.suggestions && m.suggestions.length > 0 && i === history.length - 1 && (
                <div style={{ marginLeft: 40, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: -8, marginBottom: 12 }}>
                  {m.suggestions.map((s) => {
                    const active = selectedItems.includes(s.name);
                    return (
                      <Card key={s.name} padding={12} hover onClick={() => toggleSelection(s.name)} 
                        style={{ background: active ? "var(--accent)" : "rgba(255,255,255,0.03)", borderColor: active ? "var(--accent)" : "var(--border)", cursor: "pointer" }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: active ? "var(--accent-fg)" : "var(--fg)", marginBottom: 4 }}>{s.name}</div>
                        <div style={{ fontSize: 11, color: active ? "var(--accent-fg)" : "var(--fg-dim)", lineHeight: 1.4, opacity: active ? 0.9 : 1 }}>{s.summary}</div>
                      </Card>
                    );
                  })}
                </div>
              )}
              {m.from === "ai" && m.responses && m.responses.length > 0 && i === history.length - 1 && (
                <div style={{ marginLeft: 40, display: "flex", flexDirection: "column", gap: 8, marginTop: -8, marginBottom: 12 }}>
                  {m.responses.map((r, ri) => {
                    const active = selectedItems.includes(r);
                    return (
                      <button key={ri} onClick={() => toggleSelection(r)} style={{
                        textAlign: "left", padding: "10px 14px", borderRadius: 8, fontSize: 13,
                        background: active ? "var(--accent)" : "var(--bg-elev)", border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                        color: active ? "var(--accent-fg)" : "var(--fg)", cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s ease",
                      }}>{r}</button>
                    );
                  })}
                </div>
              )}
            </React.Fragment>
          ))}
          {loading && <ChatMsg from="ai" typing={true} />}
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--border)", padding: "16px 32px 22px", background: "rgba(8, 8, 10, 0.9)", backdropFilter: "blur(8px)", position: "relative", zIndex: 1, flexShrink: 0 }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          {currentChips.length > 0 && suggestedCaps.length === 0 && (!history[history.length - 1]?.responses?.length) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {currentChips.map((c) => {
                const active = selectedItems.includes(c);
                return (
                  <button key={c} onClick={() => toggleSelection(c)} style={{
                    padding: "7px 13px", fontSize: 13, borderRadius: 99,
                    border: "1px solid var(--border)", background: active ? "var(--accent)" : "var(--bg-elev)",
                    color: active ? "var(--accent-fg)" : "var(--fg)", cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s ease",
                  }}>{c}</button>
                );
              })}
            </div>
          )}
          <div style={{ display: "flex", gap: 10 }}>
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !loading && send(draft)} placeholder="Type your answer…" autoFocus disabled={loading} />
            <Button onClick={() => send(draft)} disabled={(selectedItems.length === 0 && !draft.trim()) || loading}><Icon name="send" size={14} /></Button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Step 3: Review agent card
const WizardStep3 = ({ extracted, onNext }) => {
  const [view, setView] = React.useState("simple");
  return (
    <div style={{ flex: 1, overflow: "auto" }}>
      <div style={{ maxWidth: 880, margin: "0 auto", padding: "48px 32px" }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", letterSpacing: "0.12em" }}>STEP 03</div>
        <h1 style={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.025em", margin: "10px 0 8px" }}>Review your Agent Card</h1>
        <p style={{ color: "var(--fg-dim)", margin: "0 0 28px", fontSize: 14, lineHeight: 1.55 }}>
          This is the document partners will align boundaries against. You can keep editing it through conversation, or commit and connect.
        </p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <Tabs tabs={[{ value: "simple", label: "Simple" }, { value: "dev", label: "Developer" }]} value={view} onChange={setView} />
        </div>
        {view === "simple" ? <AgentCardSimple data={extracted} /> : <AgentCardDev data={extracted} />}
        <div style={{ marginTop: 32, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 12, color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>Will be signed with <Mono style={{ color: "var(--accent)" }}>ed25519</Mono> on confirmation</div>
          <Button size="lg" onClick={onNext}>Confirm Agent Card <Icon name="check" size={14} /></Button>
        </div>
      </div>
    </div>
  );
};

// ─── Step 4: Done
const WizardStep4 = ({ go }) => {
  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", maxWidth: 540 }}>
        <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: 12, background: "rgba(237, 237, 240, 0.1)", border: "1px solid rgba(237, 237, 240, 0.3)", color: "var(--accent)", marginBottom: 24 }}><Icon name="check" size={28} /></div>
        <h1 style={{ fontSize: 36, fontWeight: 500, letterSpacing: "-0.025em", margin: 0 }}>Your Agent Card is live.</h1>
        <p style={{ color: "var(--fg-dim)", margin: "16px 0 36px", fontSize: 15, lineHeight: 1.55 }}>Now connect to a partner to begin secure collaboration.</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <Button size="lg" onClick={() => go("connect")}>Connect to a company <Icon name="arrow" size={14} /></Button>
          <Button size="lg" variant="outline" onClick={() => go("dashboard")}>Go to dashboard</Button>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { Marketing, Signup, Login, Wizard });
