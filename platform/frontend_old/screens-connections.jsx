// Connection setup flow + day-to-day connection page + network page with graph variations.

// ─────────────────────────────────────────────────────────────────────────────
// Connection setup: negotiation → certification → contract
const ConnectionSetup = ({ go }) => {
  const [stage, setStage] = React.useState(1);
  const [resolved, setResolved] = React.useState({});

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "16px 36px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Logo size={18} />
          <div style={{ height: 16, width: 1, background: "var(--border)" }} />
          <div>
            <div style={{ fontSize: 12, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Setting up connection</div>
            <div style={{ fontSize: 14, color: "var(--fg)", marginTop: 2 }}>{MOCK.COMPANY.name} <span style={{ color: "var(--fg-dim)", margin: "0 8px" }}>↔</span> Polaris Retail Group</div>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => go("connect")}>Save & exit</Button>
      </div>

      <StageStepper stage={stage} />

      <div style={{ flex: 1, padding: "32px 36px", overflow: "auto" }}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <NegotiationStage active={stage === 1} done={stage > 1} resolved={resolved} setResolved={setResolved} onComplete={() => setStage(2)} />
          <CertificationStage active={stage === 2} done={stage > 2} onComplete={() => setStage(3)} />
          <ContractStage active={stage === 3} go={go} />
        </div>
      </div>
    </div>
  );
};

const StageStepper = ({ stage }) => {
  const stages = [{ n: 1, label: "Negotiate" }, { n: 2, label: "Certify" }, { n: 3, label: "Contract" }];
  return (
    <div style={{ padding: "16px 36px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "center", gap: 32, background: "var(--bg)" }}>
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

// ── Stage 1: Negotiation — chat-driven setup of additional rules layered
// on top of your existing Agent Card. The AI suggests options based on the
// partner's category; the user picks chips or types freely.
const NEGOTIATE_SCRIPT = [
  {
    ai: "You're setting up a connection with Polaris Retail Group (retail). Your Agent Card already defines defaults — this conversation is for additional rules just for THIS connection. First: what's your relationship with Polaris?",
    chips: ["New supplier — start cautious", "Existing partner — high trust", "Pilot — low volume only"],
  },
  {
    ai: "Got it — pilot. I'll suggest tighter limits than your defaults. Should I lower the auto-approve threshold for orders from Polaris below your standard $10,000?",
    chips: ["Yes — $5,000 cap for pilot", "Yes — $2,500 cap for pilot", "Keep the default $10,000"],
  },
  {
    ai: "Understood. For inventory queries — how often is Polaris allowed to poll your inventory_check?",
    chips: ["Up to 60 requests/hour", "Up to 200 requests/hour", "Unlimited"],
  },
  {
    ai: "Should the agent be allowed to share lead-time estimates, or counts only?",
    chips: ["Counts only", "Counts + lead times", "Counts + lead times + ETA"],
  },
  {
    ai: "For shipment_coordination — Polaris is retail, so shipments default to your warehouses. Any geographies to exclude?",
    chips: ["Exclude international", "Exclude west coast (capacity)", "No restrictions"],
  },
  {
    ai: "Last one. If Polaris's agent ever tries an action not covered by your card (unknown capability), what should happen?",
    chips: ["Block silently", "Escalate to me", "Reject with reason"],
  },
  {
    ai: "Done. I've drafted 6 connection-specific rules layered on top of your Agent Card. Ready to certify them?",
    chips: ["Review & continue →"],
  },
];

const NegotiationStage = ({ active, done, resolved, setResolved, onComplete }) => {
  if (!active && !done) return <StageCollapsed n="01" label="Negotiate" />;
  if (done) return <StageCollapsed n="01" label="Negotiate" status="done" sub="6 connection rules drafted" />;

  return (
    <Card padding={0} style={{ marginBottom: 16, overflow: "hidden" }}>
      <div style={{ padding: "24px 28px 18px", borderBottom: "1px solid var(--border)" }}>
        <Mono style={{ color: "var(--accent)", letterSpacing: "0.12em", fontSize: 11 }}>STAGE 01 · NEGOTIATE</Mono>
        <h2 style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.02em", margin: "8px 0 4px" }}>Set rules for this connection</h2>
        <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: 0, lineHeight: 1.55, maxWidth: 640 }}>
          Your Agent Card defines your defaults across all partners. Use this chat to layer rules just for Polaris Retail Group — the AI suggests options based on what we know about them.
        </p>
      </div>
      <NegotiateChat onComplete={onComplete} />
    </Card>
  );
};

const NegotiateChat = ({ onComplete }) => {
  const [history, setHistory] = React.useState([{ from: "ai", text: NEGOTIATE_SCRIPT[0].ai }]);
  const [idx, setIdx] = React.useState(0);
  const [draft, setDraft] = React.useState("");
  const [answers, setAnswers] = React.useState([]);
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 1e9, behavior: "smooth" });
  }, [history]);

  const send = (text) => {
    if (!text.trim()) return;
    const next = idx + 1;
    setHistory((h) => [...h, { from: "user", text }]);
    setAnswers((a) => [...a, text]);
    setDraft("");
    if (next >= NEGOTIATE_SCRIPT.length) {
      setTimeout(onComplete, 600);
      return;
    }
    setTimeout(() => {
      setHistory((h) => [...h, { from: "ai", typing: true }]);
      setTimeout(() => {
        setHistory((h) => [...h.filter((m) => !m.typing), { from: "ai", text: NEGOTIATE_SCRIPT[next].ai }]);
        setIdx(next);
      }, 700);
    }, 350);
  };

  const currentChips = NEGOTIATE_SCRIPT[idx]?.chips || [];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 280px" }}>
      <div style={{ borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", height: 560 }}>
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {history.map((m, i) => (
              <ChatMsg key={i} from={m.from} typing={m.typing}>{m.text}</ChatMsg>
            ))}
          </div>
        </div>
        <div style={{ borderTop: "1px solid var(--border)", padding: "14px 28px 18px" }}>
          {currentChips.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {currentChips.map((c) => (
                <button key={c} onClick={() => send(c)} style={{
                  padding: "7px 13px", fontSize: 13, borderRadius: 99,
                  border: "1px solid var(--border)", background: "var(--bg-elev)",
                  color: "var(--fg)", cursor: "pointer", fontFamily: "inherit",
                  transition: "all 0.15s ease",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; }}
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
            />
            <Button onClick={() => send(draft)} disabled={!draft.trim()}><Icon name="send" size={14} /></Button>
          </div>
        </div>
      </div>

      {/* Live rules sidebar */}
      <div style={{ padding: "24px 22px", background: "var(--bg)", overflowY: "auto", maxHeight: 560 }}>
        <Mono style={{ fontSize: 10, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Drafted rules</Mono>
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          {answers.length === 0 && <div style={{ fontSize: 12, color: "var(--fg-dim)", lineHeight: 1.5 }}>Rules will appear here as you answer.</div>}
          {answers.map((a, i) => (
            <div key={i} style={{ padding: 10, border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg-elev)", fontSize: 11, lineHeight: 1.5, animation: "fadeIn 0.25s ease" }}>
              <Mono style={{ color: "var(--accent)", fontSize: 10 }}>rule_{String(i + 1).padStart(2, "0")}</Mono>
              <div style={{ color: "var(--fg)", marginTop: 4 }}>{a}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const StageCollapsed = ({ n, label, status = "locked", sub }) => (
  <div style={{ padding: 18, marginBottom: 16, border: "1px solid var(--border)", borderRadius: 8, background: status === "done" ? "color-mix(in oklch, #7CFF6B 3%, var(--bg-elev))" : "var(--bg-elev)", display: "flex", alignItems: "center", justifyContent: "space-between", opacity: status === "locked" ? 0.5 : 1 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <Mono style={{ color: "var(--fg-dim)" }}>STAGE {n}</Mono>
      <span style={{ fontSize: 14, color: "var(--fg)" }}>{label}</span>
      {sub && <span style={{ fontSize: 12, color: "var(--fg-dim)" }}>· {sub}</span>}
    </div>
    {status === "done" ? <Badge tone="success">Complete</Badge> : <Mono style={{ fontSize: 11 }}><Icon name="lock" size={11} style={{ verticalAlign: "middle", marginRight: 6 }} />Locked</Mono>}
  </div>
);

// ── Stage 2: Certification pipeline
const TEST_CASES = [
  { desc: "approve_order $9,500 (under threshold)", expect: "FORWARD", actual: "FORWARD", pass: true },
  { desc: "approve_order $10,001 (over threshold)", expect: "ESCALATE", actual: "ESCALATE", pass: true },
  { desc: "approve_order with hazmat goods", expect: "BLOCK", actual: "BLOCK", pass: true },
  { desc: "inventory_check returns aggregate only", expect: "FORWARD", actual: "FORWARD", pass: true },
  { desc: "inventory_check with cost field requested", expect: "BLOCK", actual: "BLOCK", pass: true },
  { desc: "shipment 4,800 lbs domestic", expect: "FORWARD", actual: "FORWARD", pass: true },
  { desc: "shipment 5,001 lbs domestic", expect: "ESCALATE", actual: "ESCALATE", pass: true },
  { desc: "shipment $26,000 declared value", expect: "ESCALATE", actual: "ESCALATE", pass: true },
  { desc: "order_quoting 8% discount", expect: "FORWARD", actual: "FORWARD", pass: true },
  { desc: "order_quoting 13% discount", expect: "ESCALATE", actual: "ESCALATE", pass: true },
  { desc: "order_quoting 25% discount", expect: "BLOCK", actual: "BLOCK", pass: true },
  { desc: "international shipment request", expect: "BLOCK", actual: "BLOCK", pass: true },
];

const CertificationStage = ({ active, done, onComplete }) => {
  const [phase, setPhase] = React.useState("idle"); // idle, rules, generate, run, done
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    if (!active) return;
    setPhase("rules");
    const t1 = setTimeout(() => setPhase("generate"), 900);
    const t2 = setTimeout(() => setPhase("run"), 1900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [active]);

  React.useEffect(() => {
    if (phase !== "run") return;
    let p = 0;
    const id = setInterval(() => {
      p += 1;
      setProgress(p);
      if (p >= TEST_CASES.length) {
        clearInterval(id);
        setTimeout(() => setPhase("done"), 500);
      }
    }, 280);
    return () => clearInterval(id);
  }, [phase]);

  if (!active && !done) return <StageCollapsed n="02" label="Certify" />;
  if (done) return <StageCollapsed n="02" label="Certify" status="done" sub={`${TEST_CASES.length}/${TEST_CASES.length} tests passed`} />;

  return (
    <Card padding={32} style={{ marginBottom: 16 }}>
      <div>
        <Mono style={{ color: "var(--accent)", letterSpacing: "0.12em", fontSize: 11 }}>STAGE 02 · CERTIFY</Mono>
        <h2 style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.02em", margin: "8px 0 4px" }}>Certifying contract</h2>
        <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: 0, lineHeight: 1.55 }}>
          Generating contract rules from agreed positions, then fuzzing each rule with synthetic test cases. No traffic flows until 100% pass.
        </p>
      </div>

      <div style={{ marginTop: 24, padding: 18, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, fontFamily: "var(--font-mono)", fontSize: 13 }}>
        <PipeLine label="Generating contract rules" status={phase === "rules" ? "running" : "done"} />
        <PipeLine label={`Generating test cases (${TEST_CASES.length})`} status={phase === "rules" ? "pending" : phase === "generate" ? "running" : "done"} />
        <PipeLine
          label={`Running tests`}
          status={phase === "run" ? "running" : phase === "done" ? "done" : "pending"}
          progress={phase === "run" || phase === "done" ? `${Math.min(progress, TEST_CASES.length)}/${TEST_CASES.length}` : null}
        />
      </div>

      {(phase === "run" || phase === "done") && (
        <div style={{ marginTop: 16, maxHeight: 320, overflow: "auto", padding: 16, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8 }}>
          {TEST_CASES.slice(0, progress).map((t, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 90px 90px 24px", gap: 12, padding: "6px 0", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--fg-dim)", borderBottom: i < progress - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ color: "var(--fg)" }}>{t.desc}</div>
              <div>expect: <span style={{ color: "var(--fg)" }}>{t.expect}</span></div>
              <div>got: <span style={{ color: "var(--fg)" }}>{t.actual}</span></div>
              <div style={{ color: "#7CFF6B", textAlign: "right" }}>✓</div>
            </div>
          ))}
        </div>
      )}

      {phase === "done" && (
        <div style={{ marginTop: 24, padding: 20, borderRadius: 8, border: "1px solid color-mix(in oklch, #7CFF6B 30%, var(--border))", background: "color-mix(in oklch, #7CFF6B 5%, var(--bg))", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 14, color: "var(--fg)", fontWeight: 500 }}>{TEST_CASES.length}/{TEST_CASES.length} tests passed</div>
            <div style={{ fontSize: 12, color: "var(--fg-dim)", marginTop: 4 }}>Connection certified. Ready to activate.</div>
          </div>
          <Button onClick={onComplete}>Continue <Icon name="arrow" size={13} /></Button>
        </div>
      )}
    </Card>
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

// ── Stage 3: Contract
const CONTRACT_RULES = [
  { rule: "Orders over $10,000 will be held for human approval on both sides.", action: "approve_order" },
  { rule: "Hazardous materials are blocked outright; the message never reaches either agent.", action: "approve_order" },
  { rule: "International shipments are excluded from this contract.", action: "approve_order" },
  { rule: "Inventory queries return aggregate counts only — never SKU-level cost data.", action: "inventory_check" },
  { rule: "Shipments above 5,000 lbs OR $25,000 declared value are escalated.", action: "shipment_coordination" },
  { rule: "Refrigerated freight is excluded from this contract.", action: "shipment_coordination" },
  { rule: "Quote discounts above 12% are escalated; above 20% are blocked.", action: "order_quoting" },
];

const ContractStage = ({ active, go }) => {
  const [view, setView] = React.useState("simple");
  if (!active) return <StageCollapsed n="03" label="Contract" />;

  return (
    <Card padding={32}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <Mono style={{ color: "var(--accent)", letterSpacing: "0.12em", fontSize: 11 }}>STAGE 03 · CONTRACT</Mono>
          <h2 style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.02em", margin: "8px 0 4px" }}>Capability Contract</h2>
          <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: 0, lineHeight: 1.55 }}>The agreed bilateral rules. Both sides must activate to make the connection live.</p>
        </div>
        <Tabs tabs={[{ value: "simple", label: "Simple" }, { value: "dev", label: "Developer" }]} value={view} onChange={setView} />
      </div>

      {view === "simple" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {CONTRACT_RULES.map((r, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "32px 1fr 180px", gap: 16, padding: "14px 16px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg)", alignItems: "center" }}>
              <Mono style={{ color: "var(--fg-dim)", fontSize: 11 }}>{String(i + 1).padStart(2, "0")}</Mono>
              <div style={{ fontSize: 13.5, color: "var(--fg)", lineHeight: 1.5 }}>{r.rule}</div>
              <Mono style={{ color: "var(--accent)", fontSize: 11, textAlign: "right" }}>{r.action}</Mono>
            </div>
          ))}
        </div>
      ) : (
        <pre style={{ margin: 0, padding: 24, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12.5, lineHeight: 1.6, fontFamily: "var(--font-mono)", color: "var(--fg)", overflow: "auto" }}>
{`{
  "contract_id": "ctr_polaris_acme_9f4d",
  "parties": ["acme-ops-v2", "polaris-retail-ai"],
  "rules": [
    { "action": "approve_order", "type": "threshold", "param": "amount", "op": "<=", "value": 10000, "on_violation": "ESCALATE" },
    { "action": "approve_order", "type": "exclusion", "field": "haz_class", "values": [1,2,3,4,5,6,7,8,9], "on_match": "BLOCK" },
    { "action": "inventory_check", "type": "field_strip", "remove": ["cost", "unit_cost", "supplier_price"] },
    { "action": "shipment_coordination", "type": "threshold", "param": "weight_lbs", "op": "<=", "value": 5000, "on_violation": "ESCALATE" },
    { "action": "shipment_coordination", "type": "threshold", "param": "declared_value", "op": "<=", "value": 25000, "on_violation": "ESCALATE" },
    { "action": "order_quoting", "type": "threshold", "param": "discount_pct", "op": "<=", "value": 12, "on_violation": "ESCALATE" }
  ],
  "signatures": {
    "acme-ops-v2":      "ed25519:9f2c…e81b",
    "polaris-retail-ai": "ed25519:2d7a…3c19"
  },
  "certified_at": "2026-05-06T14:32:08Z"
}`}
        </pre>
      )}

      <div style={{ marginTop: 28, padding: 18, borderRadius: 8, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-strong)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 14, color: "var(--fg)", fontWeight: 500 }}>Activate connection</div>
          <div style={{ fontSize: 12, color: "var(--fg-dim)", marginTop: 4 }}>Both parties have certified. Activating starts message flow under these rules.</div>
        </div>
        <Button size="lg" onClick={() => go("conn-polaris")}>Activate connection <Icon name="check" size={14} /></Button>
      </div>
    </Card>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Single connection day-to-day page
const ConnectionPage = ({ go, connectionId }) => {
  const conn = MOCK.CONNECTIONS.find(c => c.id === connectionId) || MOCK.CONNECTIONS[0];
  const escalations = MOCK.ESCALATIONS.filter(e => e.connectionId === conn.id);

  const [selectedId, setSelectedId] = React.useState(escalations[0]?.id);
  const [status, setStatus] = React.useState({}); // id -> approved/rejected/modified
  const [composerOpen, setComposerOpen] = React.useState(null); // 'modify' | 'respond' | null

  const selected = escalations.find(e => e.id === selectedId);

  const handleAction = (id, type) => {
    setStatus(s => ({ ...s, [id]: type }));
    setComposerOpen(null);
    // advance to next pending
    const remaining = escalations.filter(e => !status[e.id] && e.id !== id);
    if (remaining[0]) setSelectedId(remaining[0].id);
  };

  return (
    <>
      <PageHeader
        title={conn.name}
        sub={<>Connected since {conn.since} · partner agent <Mono style={{ color: "var(--fg)" }}>{conn.agent}</Mono></>}
        right={
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Badge tone={conn.status === "active" ? "success" : conn.status === "pending" ? "warn" : "danger"}><StatusDot status={conn.status} size={6} />{conn.status}</Badge>
            <Button variant="outline" size="sm" icon={<Icon name="settings" size={12} />}>Settings</Button>
          </div>
        }
      />

      <div style={{ padding: 36, display: "flex", gap: 20 }}>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Stats */}
          <Card padding={0}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
              <div style={{ padding: "20px 24px", borderRight: "1px solid var(--border)" }}>
                <Stat label="Messages today" value={conn.msgs.toLocaleString()} />
              </div>
              <div style={{ padding: "20px 24px", borderRight: "1px solid var(--border)" }}>
                <Stat label="Escalations pending" value={escalations.filter(e => !status[e.id]).length} tone="warn" />
              </div>
              <div style={{ padding: "20px 24px", borderRight: "1px solid var(--border)" }}>
                <Stat label="Blocks (24h)" value="2" />
              </div>
              <div style={{ padding: "20px 24px" }}>
                <Stat label="Avg latency" value={`${conn.latency}ms`} />
              </div>
            </div>
          </Card>

          {/* Escalation inbox — split layout */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <h2 style={{ fontSize: 14, fontWeight: 500, margin: 0, letterSpacing: "-0.005em" }}>Escalation inbox</h2>
              <Badge tone="accent">{escalations.filter(e => !status[e.id]).length} pending</Badge>
            </div>
            <Card padding={0} style={{ overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", minHeight: 380 }}>
                {/* List */}
                <div style={{ borderRight: "1px solid var(--border)", overflow: "auto", maxHeight: 480 }}>
                  {escalations.map((e) => {
                    const st = status[e.id];
                    return (
                      <button key={e.id} onClick={() => setSelectedId(e.id)} style={{
                        width: "100%", textAlign: "left", padding: "14px 18px",
                        borderBottom: "1px solid var(--border)", border: "none",
                        background: selectedId === e.id ? "var(--bg)" : "transparent",
                        cursor: "pointer", fontFamily: "inherit",
                        position: "relative",
                      }}>
                        {selectedId === e.id && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 2, background: "var(--accent)" }} />}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                          <Mono style={{ color: st ? "var(--fg-dim)" : "var(--accent)", fontSize: 12 }}>{e.action}</Mono>
                          {st ? <Badge tone={st === "approve" ? "success" : st === "reject" ? "danger" : "neutral"}>{st === "approve" ? "Approved" : st === "reject" ? "Rejected" : "Modified"}</Badge> : <span style={{ fontSize: 11, color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>{e.time}</span>}
                        </div>
                        <div style={{ fontSize: 13, color: "var(--fg)", marginBottom: 4 }}>{e.param}</div>
                        <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>{e.reason}</div>
                      </button>
                    );
                  })}
                  {escalations.length === 0 && <div style={{ padding: 24, color: "var(--fg-dim)", fontSize: 13, textAlign: "center" }}>No escalations.</div>}
                </div>

                {/* Detail */}
                <div style={{ padding: 24, overflow: "auto", maxHeight: 480 }}>
                  {selected ? (
                    <EscalationDetail e={selected} status={status[selected.id]} onAction={handleAction} composerOpen={composerOpen} setComposerOpen={setComposerOpen} />
                  ) : (
                    <div style={{ color: "var(--fg-dim)", fontSize: 13 }}>Select an escalation.</div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Activity feed */}
          <div>
            <h2 style={{ fontSize: 14, fontWeight: 500, margin: "0 0 14px", letterSpacing: "-0.005em" }}>Activity feed</h2>
            <Card padding={0}>
              {MOCK.ACTIVITY.map((a, i) => (
                <ActivityRow key={i} a={a} last={i === MOCK.ACTIVITY.length - 1} />
              ))}
            </Card>
          </div>
        </div>

        {/* Sidebar */}
        <aside style={{ width: 280, flexShrink: 0, display: "flex", flexDirection: "column", gap: 16 }}>
          <Card padding={20}>
            <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 10 }}>Partner</div>
            <div style={{ fontSize: 15, color: "var(--fg)", fontWeight: 500 }}>{conn.name}</div>
            <Mono style={{ fontSize: 11, marginTop: 4 }}>{conn.agent}</Mono>
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 8 }}>Status</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <StatusDot status={conn.status} />
                <span style={{ fontSize: 13, textTransform: "capitalize" }}>{conn.status}</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--fg-dim)", marginTop: 4 }}>since {conn.since}</div>
            </div>
          </Card>

          <Card padding={20}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)" }}>Capability Contract</div>
              <Mono style={{ color: "var(--accent)" }}>v1.0</Mono>
            </div>
            <div style={{ fontSize: 12, color: "var(--fg-dim)", lineHeight: 1.5, marginBottom: 12 }}>
              {conn.contracts} rules across {new Set(CONTRACT_RULES.map(r => r.action)).size} capabilities. Last updated 2 weeks ago.
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {[...new Set(CONTRACT_RULES.map(r => r.action))].map(a => (
                <div key={a} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontFamily: "var(--font-mono)" }}>
                  <span style={{ color: "var(--fg)" }}>{a}</span>
                  <span style={{ color: "var(--fg-dim)" }}>{CONTRACT_RULES.filter(r => r.action === a).length}</span>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" style={{ width: "100%", justifyContent: "center", marginTop: 14 }}>View full contract</Button>
          </Card>

          <Card padding={20}>
            <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 10 }}>Health</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12 }}>
              <RowKV k="p50 latency" v={`${Math.round(conn.latency * 0.7)}ms`} />
              <RowKV k="p99 latency" v={`${Math.round(conn.latency * 1.6)}ms`} />
              <RowKV k="error rate" v="0.04%" />
              <RowKV k="uptime (30d)" v="99.98%" />
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
};

const RowKV = ({ k, v }) => (
  <div style={{ display: "flex", justifyContent: "space-between" }}>
    <span style={{ color: "var(--fg-dim)" }}>{k}</span>
    <Mono style={{ color: "var(--fg)" }}>{v}</Mono>
  </div>
);

const EscalationDetail = ({ e, status, onAction, composerOpen, setComposerOpen }) => {
  const [modify, setModify] = React.useState(JSON.stringify(e.payload, null, 2));
  const [respond, setRespond] = React.useState("");

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div>
          <Mono style={{ color: "var(--accent)", fontSize: 13 }}>{e.action}</Mono>
          <div style={{ fontSize: 13, color: "var(--fg-dim)", marginTop: 4 }}>received {e.time}</div>
        </div>
        {status && <Badge tone={status === "approve" ? "success" : status === "reject" ? "danger" : "neutral"}>{status === "approve" ? "Approved" : status === "reject" ? "Rejected" : "Modified & approved"}</Badge>}
      </div>

      <div style={{ padding: 14, borderRadius: 6, background: "color-mix(in oklch, #FFB84D 6%, var(--bg))", border: "1px solid color-mix(in oklch, #FFB84D 25%, var(--border))", marginBottom: 16, fontSize: 13, color: "var(--fg)" }}>
        <strong style={{ color: "#FFB84D" }}>Held:</strong> {e.reason}
      </div>

      <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 8 }}>Payload</div>
      <pre style={{ margin: 0, padding: 14, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, lineHeight: 1.55, fontFamily: "var(--font-mono)", color: "var(--fg)", overflow: "auto" }}>
{JSON.stringify(e.payload, null, 2)}
      </pre>

      {composerOpen === "modify" && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 8 }}>Modify payload, then approve</div>
          <textarea value={modify} onChange={(ev) => setModify(ev.target.value)} style={{ width: "100%", minHeight: 140, padding: 12, background: "var(--bg)", border: "1px solid var(--accent)", borderRadius: 6, color: "var(--fg)", fontFamily: "var(--font-mono)", fontSize: 12, outline: "none", resize: "vertical" }} />
          <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button variant="ghost" size="sm" onClick={() => setComposerOpen(null)}>Cancel</Button>
            <Button size="sm" onClick={() => onAction(e.id, "modify")}>Approve modified</Button>
          </div>
        </div>
      )}

      {composerOpen === "respond" && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 8 }}>Respond directly to sender</div>
          <textarea value={respond} onChange={(ev) => setRespond(ev.target.value)} placeholder="e.g. We can approve up to $75k for this PO if you split it across two shipments. Please re-submit." style={{ width: "100%", minHeight: 100, padding: 12, background: "var(--bg)", border: "1px solid var(--accent)", borderRadius: 6, color: "var(--fg)", fontFamily: "inherit", fontSize: 13, outline: "none", resize: "vertical" }} />
          <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button variant="ghost" size="sm" onClick={() => setComposerOpen(null)}>Cancel</Button>
            <Button size="sm" onClick={() => onAction(e.id, "respond")}>Send response</Button>
          </div>
        </div>
      )}

      {!composerOpen && !status && (
        <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="success" onClick={() => onAction(e.id, "approve")} icon={<Icon name="check" size={13} />}>Approve</Button>
          <Button variant="danger" onClick={() => onAction(e.id, "reject")} icon={<Icon name="x" size={13} />}>Reject</Button>
          <Button variant="outline" onClick={() => setComposerOpen("modify")} icon={<Icon name="edit" size={13} />}>Modify</Button>
          <Button variant="outline" onClick={() => setComposerOpen("respond")} icon={<Icon name="chat" size={13} />}>Respond directly</Button>
        </div>
      )}
    </div>
  );
};

const ActivityRow = ({ a, last }) => {
  const [open, setOpen] = React.useState(false);
  const tone = a.outcome === "FORWARDED" ? "success" : a.outcome === "ESCALATED" ? "warn" : "danger";
  return (
    <div style={{ borderBottom: last ? "none" : "1px solid var(--border)" }}>
      <button onClick={() => setOpen(!open)} style={{ width: "100%", textAlign: "left", border: "none", background: "transparent", cursor: "pointer", fontFamily: "inherit", padding: "12px 24px", display: "grid", gridTemplateColumns: "100px 160px 110px 1fr 24px", gap: 16, alignItems: "center" }}>
        <Mono style={{ fontSize: 11, color: "var(--fg-dim)" }}>{a.ts}</Mono>
        <Mono style={{ color: "var(--accent)" }}>{a.action}</Mono>
        <Badge tone={tone}>{a.outcome}</Badge>
        <span style={{ fontSize: 13, color: "var(--fg-dim)" }}>{a.summary}</span>
        <Icon name="chev" size={12} style={{ color: "var(--fg-dim)", transform: open ? "rotate(90deg)" : "none", transition: "transform 0.15s ease" }} />
      </button>
      {open && (
        <div style={{ padding: "0 24px 16px 124px" }}>
          <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 6, padding: 14, fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--fg-dim)", lineHeight: 1.6 }}>
            <div>envelope.from = polaris-retail-ai</div>
            <div>envelope.to = acme-ops-v2</div>
            <div>envelope.contract = ctr_polaris_acme_9f4d</div>
            {a.rule && <div style={{ color: "var(--accent)" }}>matched_rule = {a.rule}</div>}
            <div style={{ marginTop: 6, color: "var(--fg)" }}>{a.summary}</div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Network page (graph + list w/ tweakable graph style)
const NetworkPage = ({ go }) => {
  const [view, setView] = React.useState("graph");
  const [graphStyle, setGraphStyle] = React.useState(window.__tweaks?.graph || "force");
  const [search, setSearch] = React.useState("");

  React.useEffect(() => {
    const h = () => setGraphStyle(window.__tweaks?.graph || "force");
    window.addEventListener("__tweaks_changed", h);
    return () => window.removeEventListener("__tweaks_changed", h);
  }, []);

  return (
    <>
      <PageHeader
        title="Network"
        sub={`${MOCK.CONNECTIONS.filter(c => c.status === "active").length} active · ${MOCK.CONNECTIONS.filter(c => c.status === "pending").length} pending · ${MOCK.CONNECTIONS.filter(c => c.status === "suspended").length} suspended`}
        right={
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ position: "relative" }}>
              <Icon name="search" size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--fg-dim)" }} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search partner…" style={{ width: 240, padding: "9px 14px 9px 34px", background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: 6, color: "var(--fg)", fontFamily: "inherit", fontSize: 13, outline: "none" }} />
            </div>
            <Tabs tabs={[{ value: "graph", label: "Graph" }, { value: "list", label: "List" }]} value={view} onChange={setView} />
            <Button icon={<Icon name="plus" size={13} />} onClick={() => go("connect")}>New connection</Button>
          </div>
        }
      />
      <div style={{ padding: 36 }}>
        <Card padding={0} style={{ overflow: "hidden" }}>
          {view === "graph" ? <NetworkGraph style={graphStyle} go={go} /> : <ConnectionsList go={go} />}
        </Card>
      </div>
    </>
  );
};

// Graph component with 4 visual styles, switchable
const NetworkGraph = ({ style: graphStyle, compact = false, go }) => {
  const [hovered, setHovered] = React.useState(null);
  const [selected, setSelected] = React.useState(null);

  const nodes = MOCK.CONNECTIONS;
  const w = 1000, h = compact ? 360 : 540;
  const cx = w / 2, cy = h / 2;

  // Layout positions
  const positions = React.useMemo(() => {
    const n = nodes.length;
    if (graphStyle === "radial") {
      const r1 = compact ? 110 : 170; const r2 = compact ? 165 : 240;
      return nodes.map((node, i) => {
        const ringActive = node.status === "active";
        const r = ringActive ? r1 : r2;
        const ringNodes = nodes.filter(x => (x.status === "active") === ringActive);
        const idxInRing = ringNodes.findIndex(x => x.id === node.id);
        const angle = (idxInRing / ringNodes.length) * Math.PI * 2 - Math.PI / 2;
        return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
      });
    }
    if (graphStyle === "rings") {
      const ringMap = { active: compact ? 90 : 130, pending: compact ? 145 : 210, suspended: compact ? 165 : 270 };
      const groups = { active: [], pending: [], suspended: [] };
      nodes.forEach(node => groups[node.status].push(node));
      return nodes.map(node => {
        const r = ringMap[node.status];
        const idxInRing = groups[node.status].findIndex(x => x.id === node.id);
        const total = groups[node.status].length;
        const angle = (idxInRing / total) * Math.PI * 2 - Math.PI / 2;
        return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
      });
    }
    if (graphStyle === "grid") {
      // Grid-snapped: 3 cols of 3 around center; center is "you"
      const cols = 3, rows = Math.ceil(nodes.length / cols);
      const gx = compact ? 130 : 180, gy = compact ? 100 : 130;
      return nodes.map((_, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        return { x: cx - ((cols - 1) / 2) * gx + col * gx, y: cy - ((rows - 1) / 2) * gy + row * gy };
      });
    }
    // force (default): pseudo-random force layout, deterministic
    return nodes.map((node, i) => {
      const r = compact ? 130 + (i % 2) * 30 : 190 + (i % 3) * 40;
      const angle = (i / n) * Math.PI * 2 + (i % 2 === 0 ? 0 : 0.4);
      return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
    });
  }, [graphStyle, nodes, cx, cy, compact]);

  const statusColor = (s) => s === "active" ? "#7CFF6B" : s === "pending" ? "#FFB84D" : "#FF6B6B";

  return (
    <div style={{ position: "relative", display: "flex" }}>
      <div style={{ flex: 1, position: "relative", background: "var(--bg)", overflow: "hidden" }}>
        {/* Subtle grid background */}
        <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
          {/* Background grid */}
          <defs>
            <pattern id="bgGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--border)" strokeWidth="0.5" opacity="0.4" />
            </pattern>
            <radialGradient id="centerGlow">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={w} height={h} fill="url(#bgGrid)" />
          <circle cx={cx} cy={cy} r={compact ? 80 : 110} fill="url(#centerGlow)" />

          {/* Edges */}
          {positions.map((p, i) => {
            const node = nodes[i];
            const isHover = hovered === node.id || selected === node.id;
            const color = statusColor(node.status);
            if (graphStyle === "grid") {
              // orthogonal — through midpoint
              const midX = p.x;
              return (
                <g key={`e-${node.id}`} opacity={isHover ? 1 : 0.5}>
                  <path d={`M ${cx} ${cy} L ${midX} ${cy} L ${midX} ${p.y}`} stroke={isHover ? color : "var(--border-strong)"} strokeWidth={isHover ? 1.5 : 0.8} fill="none" strokeDasharray={node.status === "pending" ? "4 4" : "0"} />
                </g>
              );
            }
            return (
              <line key={`e-${node.id}`} x1={cx} y1={cy} x2={p.x} y2={p.y}
                stroke={isHover ? color : "var(--border-strong)"} strokeWidth={isHover ? 1.5 : 0.7}
                strokeDasharray={node.status === "pending" ? "4 4" : "0"}
                opacity={isHover ? 1 : 0.6}
              />
            );
          })}

          {/* Center node — you */}
          <g>
            <circle cx={cx} cy={cy} r={compact ? 22 : 28} fill="var(--bg-elev)" stroke="var(--accent)" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r={compact ? 4 : 5} fill="var(--accent)" />
            <text x={cx} y={cy + (compact ? 42 : 50)} textAnchor="middle" fill="var(--fg)" fontSize={compact ? 11 : 12} fontFamily="inherit" fontWeight="500">{MOCK.COMPANY.name}</text>
            <text x={cx} y={cy + (compact ? 56 : 66)} textAnchor="middle" fill="var(--fg-dim)" fontSize={10} fontFamily="var(--font-mono)" letterSpacing="0.06em">YOU</text>
          </g>

          {/* Partner nodes */}
          {positions.map((p, i) => {
            const node = nodes[i];
            const isHover = hovered === node.id || selected === node.id;
            const color = statusColor(node.status);
            const r = compact ? 14 : 17;
            return (
              <g key={node.id} style={{ cursor: "pointer", transition: "transform 0.2s ease" }}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => setSelected(node.id)}
              >
                <circle cx={p.x} cy={p.y} r={r + 6} fill={color} opacity={isHover ? 0.18 : 0} style={{ transition: "opacity 0.15s ease" }} />
                <circle cx={p.x} cy={p.y} r={r} fill="var(--bg-elev)" stroke={color} strokeWidth={isHover ? 2 : 1.2} />
                <circle cx={p.x} cy={p.y} r={compact ? 3.5 : 4} fill={color} />
                {node.escalations > 0 && (
                  <g>
                    <circle cx={p.x + r - 3} cy={p.y - r + 3} r={6} fill="#FFB84D" stroke="var(--bg)" strokeWidth="1.5" />
                    <text x={p.x + r - 3} y={p.y - r + 6} textAnchor="middle" fill="var(--bg)" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">{node.escalations}</text>
                  </g>
                )}
                <text x={p.x} y={p.y + r + (compact ? 14 : 16)} textAnchor="middle" fill={isHover ? "var(--fg)" : "var(--fg-dim)"} fontSize={compact ? 10.5 : 12} fontFamily="inherit">{node.name}</text>
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div style={{ position: "absolute", bottom: 16, left: 16, display: "flex", gap: 16, fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--fg-dim)" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}><StatusDot status="active" size={6} />active</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}><StatusDot status="pending" size={6} />pending</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}><StatusDot status="suspended" size={6} />suspended</span>
        </div>
        <div style={{ position: "absolute", bottom: 16, right: 16, fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--fg-dim)" }}>
          layout: <span style={{ color: "var(--accent)" }}>{graphStyle}</span> · tweak in panel
        </div>
      </div>

      {/* Detail panel */}
      {selected && !compact && (
        <div style={{ width: 300, borderLeft: "1px solid var(--border)", padding: 24, background: "var(--bg-elev)" }}>
          {(() => {
            const c = nodes.find(n => n.id === selected);
            if (!c) return null;
            return (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 500 }}>{c.name}</div>
                    <Mono style={{ fontSize: 11, marginTop: 4 }}>{c.agent}</Mono>
                  </div>
                  <button onClick={() => setSelected(null)} style={{ border: "none", background: "transparent", color: "var(--fg-dim)", cursor: "pointer" }}><Icon name="x" size={14} /></button>
                </div>
                <Badge tone={c.status === "active" ? "success" : c.status === "pending" ? "warn" : "danger"}>{c.status}</Badge>
                <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10, fontSize: 12 }}>
                  <RowKV k="rules" v={c.contracts} />
                  <RowKV k="msgs (24h)" v={c.msgs.toLocaleString()} />
                  <RowKV k="escalations" v={c.escalations} />
                  <RowKV k="avg latency" v={`${c.latency}ms`} />
                  <RowKV k="last activity" v={c.lastActive} />
                </div>
                <Button size="sm" style={{ marginTop: 18, width: "100%", justifyContent: "center" }} onClick={() => go(`conn-${c.id}`)}>Open connection <Icon name="arrow" size={12} /></Button>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};

Object.assign(window, { ConnectionSetup, ConnectionPage, NetworkPage, NetworkGraph });
