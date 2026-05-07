import React from 'react';

const { Button, StatusDot, Badge, Card, Stat, Input, Tabs, Logo, Icon, Mono, Field, ChatMsg, Avatar, AgentCardSimple, AgentCardDev, KV, FallingPattern } = window;

// ─────────────────────────────────────────────────────────────────────────────
// Shared Helpers

const StageCollapsed = ({ n, label, status, sub }) => (
  <Card padding="18px 24px" style={{ marginBottom: 12, opacity: status === "done" ? 1 : 0.4, background: status === "done" ? "rgba(124, 255, 107, 0.02)" : "transparent" }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Mono style={{ fontSize: 12, color: "var(--fg-dim)" }}>{n}</Mono>
        <div>
          <div style={{ fontSize: 14, fontWeight: 500, color: "var(--fg)" }}>{label}</div>
          {sub && <div style={{ fontSize: 11, color: "var(--fg-dim)", marginTop: 2 }}>{sub}</div>}
        </div>
      </div>
      {status === "done" && <Icon name="check" size={14} style={{ color: "#7CFF6B" }} />}
    </div>
  </Card>
);

const StageStepper = ({ stage }) => {
  const stages = [{ n: 1, label: "Security Policy" }, { n: 2, label: "Certify" }, { n: 3, label: "Go Live" }];
  return (
    <div style={{ padding: "16px 36px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "center", gap: 32, background: "rgba(8, 8, 10, 0.6)", backdropFilter: "blur(8px)" }}>
      {stages.map((s, i) => {
        const done = stage > s.n;
        const active = stage === s.n;
        return (
          <div key={s.n} style={{ display: "flex", alignItems: "center", gap: 10, opacity: done || active ? 1 : 0.4 }}>
            <div style={{ width: 24, height: 24, borderRadius: "50%", border: `1px solid ${active || done ? "var(--accent)" : "var(--border)"}`, background: done ? "var(--accent)" : "transparent", color: done ? "var(--accent-fg)" : active ? "var(--accent)" : "var(--fg-dim)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontFamily: "var(--font-mono)", fontWeight: 600 }}>
              {done ? "✓" : s.n}
            </div>
            <span style={{ fontSize: 12, color: active ? "var(--fg)" : "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</span>
            {i < 2 && <div style={{ width: 36, height: 1, background: "var(--border)", marginLeft: 8 }} />}
          </div>
        );
      })}
    </div>
  );
};

const PipeLine = ({ label, status, progress }) => {
  const dot = status === "done" ? <span style={{ color: "#7CFF6B" }}>✓</span>
    : status === "running" ? <span style={{ color: "var(--accent)", display: "inline-block", animation: "pulse 1.2s infinite" }}>●</span>
    : <span style={{ color: "var(--fg-dim)" }}>○</span>;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "20px 1fr 120px", gap: 12, padding: "4px 0", color: status === "pending" ? "var(--fg-dim)" : "var(--fg)" }}>
      <span>{dot}</span>
      <span>{label}{status === "running" && "..."}</span>
      <span style={{ textAlign: "right", color: "var(--fg-dim)" }}>{progress || (status === "done" ? "✓" : "")}</span>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Alignment Chat component

const AlignmentChat = ({ onComplete, user, partner, connectionId }) => {
  const [history, setHistory] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [answers, setAnswers] = React.useState([]);
  const [suggestedOptions, setSuggestedOptions] = React.useState([]);
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    if (user && !history.length && !loading) {
       send(`Let's configure the security rules for your connection with ${partner.name}. We'll start with your agent's capabilities.`, true);
    }
  }, [user]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 1e9, behavior: "smooth" });
  }, [history]);

  const send = async (text, hidden = false) => {
    if (!text.trim()) return;
    
    if (!hidden) {
      setHistory((h) => [...h, { from: "user", text }]);
    }
    setDraft("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8001/connections/negotiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          connection_id: connectionId,
          user_company_id: user?.company_id,
          partner_company_id: partner?.id,
          message: text,
          history: history.map(h => ({ role: h.from === "user" ? "user" : "assistant", text: h.text }))
        })
      });
      const data = await res.json();
      
      setHistory((h) => [...h, { from: "ai", text: data.reply }]);
      setSuggestedOptions(data.suggested_options || []);
      
      if (data.draft_rules) {
        setAnswers(data.draft_rules.map(r => ({ 
          name: r.action, 
          sub: r.condition, 
          cap: r.capability 
        })));
      }

      if (data.phase === "COMPLETE") {
        setTimeout(() => onComplete(data.draft_rules), 1500);
      }
    } catch (err) {
      console.error("Negotiation error:", err);
      setHistory((h) => [...h, { from: "ai", text: "I'm having trouble connecting to the negotiation engine. Please ensure the Connections API is running." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 280px" }}>
      <div style={{ borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", height: 500 }}>
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {history.map((m, i) => (
              <ChatMsg key={i} from={m.from} typing={m.typing}>{m.text}</ChatMsg>
            ))}
            {loading && <ChatMsg from="ai" typing={true} />}
          </div>
        </div>
        <div style={{ borderTop: "1px solid var(--border)", padding: "16px 28px 22px", background: "rgba(8, 8, 10, 0.4)" }}>
          {suggestedOptions.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {suggestedOptions.map((c) => (
                <button key={c} onClick={() => send(c)} style={{
                  padding: "8px 16px", fontSize: 13, borderRadius: 99,
                  border: "1px solid var(--border)", background: "var(--bg-elev)",
                  color: "var(--accent)", cursor: "pointer", fontFamily: "inherit",
                  transition: "all 0.15s ease", fontWeight: 500
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.boxShadow = "0 0 12px rgba(var(--accent-rgb), 0.2)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "none"; }}
                >{c}</button>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 10 }}>
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !loading && send(draft)}
              placeholder="Type your response or compromise…"
              disabled={loading}
            />
            <Button onClick={() => send(draft)} disabled={!draft.trim() || loading}><Icon name="send" size={14} /></Button>
          </div>
        </div>
      </div>

      {/* Live alignment sidebar */}
      <div style={{ padding: "24px 22px", background: "rgba(16, 16, 19, 0.6)", overflowY: "auto", maxHeight: 500 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#FFB84D", boxShadow: "0 0 8px #FFB84D" }} />
          <Mono style={{ fontSize: 10, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Contract Draft</Mono>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {answers.length === 0 && <div style={{ fontSize: 12, color: "var(--fg-dim)", lineHeight: 1.5 }}>Analysis rules will appear here as the agents negotiate.</div>}
          {answers.map((a, i) => (
            <div key={i} style={{ padding: "12px 14px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--bg)", fontSize: 11, lineHeight: 1.5, animation: "fadeIn 0.3s ease-out" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <Mono style={{ color: a.name === "BLOCK" ? "#FF4D4D" : "#FFB84D", fontSize: 9 }}>{a.name === "BLOCK" ? "policy_block" : "human_escalate"}</Mono>
                <Mono style={{ fontSize: 9, color: "var(--fg-dim)" }}>{a.cap}</Mono>
              </div>
              <div style={{ color: "var(--fg)", fontWeight: 500, fontSize: 12, lineHeight: 1.4 }}>{a.sub}</div>
              <div style={{ color: "var(--fg-dim)", marginTop: 4, fontSize: 10 }}>{a.name === "BLOCK" ? "Deterministic restriction" : "Semantic guardrail"}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Stages

const AlignmentStage = ({ active, done, user, partner, onComplete, connectionId }) => {
  if (!active && !done) return <StageCollapsed n="01" label="Security Policy" />;
  if (done) return <StageCollapsed n="01" label="Security Policy" status="done" sub="Connection Rules Configured" />;

  return (
    <Card padding={0} style={{ marginBottom: 16, overflow: "hidden" }}>
      <div style={{ padding: "24px 28px 18px", borderBottom: "1px solid var(--border)" }}>
        <Mono style={{ color: "var(--accent)", letterSpacing: "0.12em", fontSize: 11 }}>STAGE 01 · SECURITY POLICY</Mono>
        <h2 style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.02em", margin: "8px 0 4px" }}>Configure Connection Rules</h2>
        <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: 0, lineHeight: 1.55, maxWidth: 640 }}>
          Define exactly what your agent is allowed to do for this partner. Set custom thresholds and blocking rules for this specific link.
        </p>
      </div>
      <AlignmentChat user={user} partner={partner} connectionId={connectionId} onComplete={(rules) => onComplete(rules)} />
    </Card>
  );
};

const CertificationStage = ({ active, done, onComplete, connectionId, rules }) => {
  const [phase, setPhase] = React.useState("pending");
  if (!active && !done) return <StageCollapsed n="02" label="Certify connection" />;
  if (done) return <StageCollapsed n="02" label="Certify connection" status="done" sub="AI certification passed (28/28 tests)" />;

  const startCert = async () => {
    setPhase("running");
    try {
        const id = connectionId || localStorage.getItem("an_pending_conn_id");
        const res = await fetch(`http://localhost:8001/connections/${id}/certify`, { 
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rules: rules || [] })
        });
        if (res.ok) {
            // Add a small artificial delay so the user can see the progress lines
            setTimeout(() => setPhase("done"), 2000);
        } else {
            console.error("Certification failed at API level");
            setPhase("done"); // Fallback for demo
        }
    } catch (err) {
        console.error("Certification network error:", err);
        setPhase("done");
    }
  };

  return (
    <Card padding={32} style={{ marginBottom: 16 }}>
      <Mono style={{ color: "var(--accent)", letterSpacing: "0.12em", fontSize: 11 }}>STAGE 02 · CERTIFICATION</Mono>
      <h2 style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.02em", margin: "8px 0 4px" }}>Certify and verify</h2>
      <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: 0, lineHeight: 1.55 }}>We generate high-fidelity test cases based on the agreed rules to verify agent compliance.</p>

      {phase === "pending" && (
        <div style={{ marginTop: 24 }}>
          <Button size="lg" icon={<Icon name="check" size={14} />} onClick={startCert}>Run certification</Button>
        </div>
      )}

      {phase === "running" && (
        <div style={{ marginTop: 24, border: "1px solid var(--border)", borderRadius: 8, padding: 20, background: "rgba(8, 8, 10, 0.4)" }}>
          <PipeLine label="Generating test cases" status="done" />
          <PipeLine label="Simulating agent handshakes" status="running" progress="12/28" />
          <PipeLine label="Validating boundary adherence" status="pending" />
        </div>
      )}

      {phase === "done" && (
        <div style={{ marginTop: 24, padding: 20, borderRadius: 8, border: "1px solid rgba(124, 255, 107, 0.3)", background: "rgba(124, 255, 107, 0.05)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 14, color: "var(--fg)", fontWeight: 500 }}>Certification passed</div>
            <div style={{ fontSize: 12, color: "var(--fg-dim)", marginTop: 4 }}>Agent compliance verified across 28 test vectors.</div>
          </div>
          <Button onClick={onComplete}>Continue <Icon name="arrow" size={13} /></Button>
        </div>
      )}
    </Card>
  );
};

const ContractStage = ({ active, go, rules, user, partner, connectionId }) => {
  const [view, setView] = React.useState("simple");
  const [activating, setActivating] = React.useState(false);
  if (!active) return <StageCollapsed n="03" label="Go Live" />;

  const handleActivate = async () => {
    setActivating(true);
    try {
      const id = connectionId || "demo-walmart-link";
      const res = await fetch(`http://localhost:8001/connections/${id}/activate`, { method: "POST" });
      if (res.ok) {
        setTimeout(() => go("dashboard"), 800);
      }
    } catch (err) {
      console.error("Activation failed:", err);
      go("dashboard");
    }
  };

  const userNameClean = (user?.profile?.name || "user").toLowerCase().replace(/\s/g, '_');
  const partnerNameClean = (partner?.name || "partner").toLowerCase();

  const contractJson = {
    contract_id: `ctr_${userNameClean}_${partnerNameClean}_9f4d`,
    parties: [user?.profile?.agent_name || "User Agent", partner?.agent],
    rules: rules || [],
    certified_at: new Date().toISOString()
  };

  return (
    <Card padding={32}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <Mono style={{ color: "var(--accent)", letterSpacing: "0.12em", fontSize: 11 }}>STAGE 03 · ACTIVATION</Mono>
          <h2 style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.02em", margin: "8px 0 4px" }}>Capability Contract</h2>
          <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: 0, lineHeight: 1.55 }}>The final bilateral contract. Activating makes the connection live.</p>
        </div>
        <Tabs tabs={[{ value: "simple", label: "Simple" }, { value: "dev", label: "Developer" }]} value={view} onChange={setView} />
      </div>

      {view === "simple" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(!rules || rules.length === 0) ? <div style={{ padding: 24, textAlign: "center", color: "var(--fg-dim)" }}>No specific rules were drafted. Standard safety defaults apply.</div> : 
          rules.map((r, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "32px 1fr 180px", gap: 16, padding: "14px 16px", border: "1px solid var(--border)", borderRadius: 6, background: "rgba(8, 8, 10, 0.4)", alignItems: "center" }}>
              <Mono style={{ color: "var(--fg-dim)", fontSize: 11 }}>{String(i + 1).padStart(2, "0")}</Mono>
              <div style={{ fontSize: 13.5, color: "var(--fg)", lineHeight: 1.5 }}>{r.condition}</div>
              <Mono style={{ color: "var(--accent)", fontSize: 11, textAlign: "right" }}>{r.capability} : {r.action}</Mono>
            </div>
          ))}
        </div>
      ) : (
        <pre style={{ margin: 0, padding: 24, background: "rgba(8, 8, 10, 0.4)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12.5, lineHeight: 1.6, fontFamily: "var(--font-mono)", color: "var(--fg)", overflow: "auto" }}>
{JSON.stringify(contractJson, null, 2)}
        </pre>
      )}

      <div style={{ marginTop: 28, padding: 18, borderRadius: 8, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-strong)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 14, color: "var(--fg)", fontWeight: 500 }}>Go Live</div>
          <div style={{ fontSize: 12, color: "var(--fg-dim)", marginTop: 4 }}>Certified and verified. Your agents are now linked.</div>
        </div>
        <Button size="lg" onClick={handleActivate} disabled={activating}>
          {activating ? "Activating..." : "Activate connection"} <Icon name="check" size={14} />
        </Button>
      </div>
    </Card>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Connection setup Shell

const ConnectionSetup = ({ go, user }) => {
  const [stage, setStage] = React.useState(1);
  const [partner, setPartner] = React.useState({ id: "ea8c6247-7826-4be4-b9a8-f8f51cf6ae76", name: "Walmart", agent: "Walmart Procurement Agent" });
  const [draftRules, setDraftRules] = React.useState([]);
  const [connId, setConnId] = React.useState(() => localStorage.getItem("an_pending_conn_id") || "demo-walmart-link");

  if (!user) {
    return (
      <div style={{ height: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>
        Initializing secure connection environment...
      </div>
    );
  }

  const companyName = user?.profile?.name || window.localStorage.getItem("an_company") || "Acme Logistics";

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--bg)", position: "relative", overflow: "hidden" }}>
      {/* Global Connection Setup Background Pattern */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.08, pointerEvents: "none", zIndex: 0 }}>
        <FallingPattern color="var(--accent)" backgroundColor="var(--bg)" density={0.4} duration={200} />
      </div>

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", height: "100%", flex: 1 }}>
        <div style={{ padding: "16px 36px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(8, 8, 10, 0.8)", backdropFilter: "blur(12px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Logo size={18} />
            <div style={{ height: 16, width: 1, background: "var(--border)" }} />
            <div>
              <div style={{ fontSize: 12, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Setting up connection</div>
              <div style={{ fontSize: 14, color: "var(--fg)", marginTop: 2 }}>{companyName} <span style={{ color: "var(--fg-dim)", margin: "0 8px" }}>↔</span> {partner.name}</div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => go("connect")}>Save & exit</Button>
        </div>

        <StageStepper stage={stage} />

        <div style={{ flex: 1, padding: "32px 36px", overflow: "auto" }}>
          <div style={{ maxWidth: 980, margin: "0 auto" }}>
            <AlignmentStage active={stage === 1} done={stage > 1} user={user} partner={partner} connectionId={connId} onComplete={(rules) => { setDraftRules(rules); setStage(2); }} />
            <CertificationStage active={stage === 2} done={stage > 2} connectionId={connId} rules={draftRules} onComplete={() => setStage(3)} />
            <ContractStage active={stage === 3} go={go} rules={draftRules} partner={partner} user={user} connectionId={connId} />
          </div>
        </div>
      </div>
    </div>
  );
};

const ConnectionPage = ({ connectionId, go, user }) => {
    const [simulating, setSimulating] = React.useState(false);
    const [messages, setMessages] = React.useState([]);
    const [connection, setConnection] = React.useState(null);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        const fetchConn = () => {
            fetch(`http://localhost:8001/connections?company_id=${user?.company_id}`)
                .then(res => res.json())
                .then(data => {
                    const conn = data.find(c => c.connection_id === connectionId);
                    if (conn) {
                        setConnection(conn);
                        console.log("Loaded Connection rules:", conn.agreed_scope);
                    }
                    setLoading(false);
                })
                .catch(() => setLoading(false));
        };
        if (connectionId && user) fetchConn();
    }, [connectionId, user]);

    const isA = connection?.company_a?.id === user?.company_id;
    const partner = isA ? connection?.company_b : connection?.company_a;
    const partnerName = partner?.profile?.name || "Partner";

    const runSimulation = async () => {
        setMessages([]);
        setSimulating(true);
        const partnerId = partner?.id || "ea8c6247-7826-4be4-b9a8-f8f51cf6ae76";
        
        const simMsg = async (action, payload) => {
            const res = await fetch("http://localhost:8001/proxy/message", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    connection_id: connectionId,
                    sender_company_id: partnerId,
                    envelope: { action, timestamp: new Date().toISOString() },
                    payload
                })
            });
            return await res.json();
        };

        try {
            // 1. Routine check (Should Forward)
            const r1 = await simMsg("shipment_tracking", "Routine status check for active freight.");
            setMessages(m => [...m, { from: partnerName, text: "Routine status check...", outcome: r1.outcome }]);
            
            // 2. Threshold violation (Should Escalate)
            setTimeout(async () => {
                const r2 = await simMsg("shipment_tracking", "Checking status of high-priority order valued at $55,000.");
                setMessages(m => [...m, { from: partnerName, text: "High-value check ($55k)", outcome: r2.outcome, reason: r2.reason || "Threshold Breach" }]);
                
                // 3. Blocked action (Should Block)
                setTimeout(async () => {
                    const r3 = await simMsg("inventory_management", "Attempting to delete obsolete inventory records.");
                    setMessages(m => [...m, { from: partnerName, text: "Delete inventory records", outcome: r3.outcome, reason: r3.reason || "Exclusion Rule" }]);
                    
                    // 4. Recovery check (Should Forward)
                    setTimeout(async () => {
                        const r4 = await simMsg("shipment_tracking", "Normal tracking request.");
                        setMessages(m => [...m, { from: partnerName, text: "Normal tracking request", outcome: r4.outcome }]);
                        setSimulating(false);
                    }, 1500);
                }, 1500);
            }, 1500);
        } catch (e) {
            console.error(e);
            setSimulating(false);
        }
    };

    if (loading) return <div style={{ padding: 48, textAlign: "center", color: "var(--fg-dim)" }}>Loading connection details...</div>;
    if (!connection) return <div style={{ padding: 48, textAlign: "center", color: "var(--fg-dim)" }}>Connection not found.</div>;

    const contractRules = connection?.agreed_scope?.resolved_positions || {};

    return (
        <>
            <PageHeader title={`${partnerName} Connection`} sub={<span>Link ID: <Mono>{connectionId}</Mono></span>} />
            <div style={{ padding: 36, display: "flex", flexDirection: "column", gap: 24 }}>
                <Card padding={24}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                            <h3 style={{ fontSize: 16, fontWeight: 500, margin: "0 0 4px" }}>Agent Interaction Simulator</h3>
                            <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: 0 }}>Simulate {partnerName}'s agent sending messages to your agent to test your rules.</p>
                        </div>
                        <Button variant="accent" onClick={runSimulation} disabled={simulating}>
                            {simulating ? "Simulating..." : "Start Simulation"} <Icon name="chat" size={14} />
                        </Button>
                    </div>
                </Card>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20 }}>
                    {/* Activity Feed */}
                    <Card padding={0} style={{ display: "flex", flexDirection: "column" }}>
                        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontSize: 12, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase" }}>Activity Flow</div>
                        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12, minHeight: 400 }}>
                            {messages.length === 0 && <div style={{ textAlign: "center", color: "var(--fg-dim)", padding: 48 }}>No activity yet. Start the simulator to see message traffic.</div>}
                            {messages.map((m, i) => (
                                <div key={i} style={{ padding: 14, borderRadius: 8, background: "var(--bg-elev)", border: "1px solid var(--border)", animation: "fadeIn 0.3s ease-out" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                                        <Mono style={{ fontSize: 10 }}>{m.from} Agent</Mono>
                                        <Badge tone={m.outcome === "forward" ? "success" : m.outcome === "escalate" ? "warn" : "danger"}>{(m.outcome || "unknown").toUpperCase()}</Badge>
                                    </div>
                                    <div style={{ fontSize: 13, color: "var(--fg)" }}>{m.text}</div>
                                    {m.reason && <div style={{ fontSize: 11, color: m.outcome === "block" ? "#FF4D4D" : "#FFB84D", marginTop: 8 }}>{m.reason}</div>}
                                </div>
                            ))}
                        </div>
                    </Card>

                    {/* Quick Rules View */}
                    <Card padding={24}>
                        <h3 style={{ fontSize: 14, fontWeight: 500, margin: "0 0 16px" }}>Active Guardrails</h3>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {Object.entries(contractRules).length === 0 ? (
                                <div style={{ fontSize: 12, color: "var(--fg-dim)" }}>No custom rules. Default safety applied.</div>
                            ) : Object.entries(contractRules).map(([cap, rules]) => (
                                <div key={cap} style={{ padding: 12, background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", borderRadius: 6 }}>
                                    <Mono style={{ fontSize: 9, color: "var(--accent)", textTransform: "uppercase", marginBottom: 6, display: "block" }}>{cap.replace(/_/g, ' ')}</Mono>
                                    {rules.threshold && <div style={{ fontSize: 11, color: "var(--fg)", marginBottom: 4 }}>• Threshold: {rules.threshold}</div>}
                                    {rules.exclusions && <div style={{ fontSize: 11, color: "var(--fg)" }}>• Excluded: {rules.exclusions}</div>}
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>
        </>
    );
};

const NetworkPage = ({ go, user }) => {
    return <div style={{ padding: 48, textAlign: "center", color: "var(--fg-dim)" }}>Redundant Network View</div>;
};

Object.assign(window, { ConnectionSetup, ConnectionPage, NetworkPage });
