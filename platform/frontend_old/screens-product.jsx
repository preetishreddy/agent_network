// Logged-in product shell + dashboard, agent card, connect.
// Sidebar nav lives here; pages are routed by the parent App.

const ProductShell = ({ page, go, children }) => {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "dashboard" },
    { id: "agent-card", label: "My Agent Card", icon: "card" },
    { id: "connect", label: "Connections", icon: "plug" },
    { id: "network", label: "Network", icon: "network" },
  ];
  const pendingTotal = MOCK.ESCALATIONS.length;

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside style={{
        width: 240, flexShrink: 0,
        borderRight: "1px solid var(--border)",
        display: "flex", flexDirection: "column",
        background: "color-mix(in oklch, var(--bg) 88%, transparent)",
        backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)",
        position: "sticky", top: 0, height: "100vh",
      }}>
        <div style={{ padding: "20px 18px", borderBottom: "1px solid var(--border)" }}>
          <div onClick={() => go("marketing")} style={{ cursor: "pointer" }}><Logo size={18} /></div>
          <div style={{ marginTop: 14, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg-elev)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 12, color: "var(--fg)", fontWeight: 500 }}>{MOCK.COMPANY.name}</div>
              <div style={{ fontSize: 10, color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>{MOCK.COMPANY.agentName}</div>
            </div>
            <StatusDot status="active" />
          </div>
        </div>

        <nav style={{ flex: 1, padding: "16px 10px", display: "flex", flexDirection: "column", gap: 2 }}>
          {navItems.map((n) => {
            const active = page === n.id || (n.id === "connect" && (page === "connect" || page.startsWith("conn")));
            return (
              <button key={n.id} onClick={() => go(n.id)} style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "8px 12px", borderRadius: 6, border: "none",
                background: active ? "var(--bg-elev)" : "transparent",
                color: active ? "var(--fg)" : "var(--fg-dim)",
                cursor: "pointer", fontFamily: "inherit", fontSize: 13,
                width: "100%", textAlign: "left",
                transition: "background 0.15s ease, color 0.15s ease",
              }}
              onMouseEnter={(e) => !active && (e.currentTarget.style.color = "var(--fg)")}
              onMouseLeave={(e) => !active && (e.currentTarget.style.color = "var(--fg-dim)")}
              >
                <Icon name={n.icon} size={15} />
                <span>{n.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Escalations summary */}
        <div style={{ padding: 14, borderTop: "1px solid var(--border)" }}>
          <button onClick={() => go("conn-northstar")} style={{
            width: "100%", textAlign: "left", padding: 14, borderRadius: 8,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border-strong)",
            cursor: "pointer", fontFamily: "inherit", color: "var(--fg)",
            transition: "background 0.15s ease",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <Icon name="bell" size={13} style={{ color: "var(--accent)" }} />
              <span style={{ fontSize: 11, color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)" }}>Escalation inbox</span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 500, color: "var(--fg)", letterSpacing: "-0.02em", marginBottom: 2 }}>{pendingTotal}</div>
            <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>pending across {new Set(MOCK.ESCALATIONS.map(e => e.connectionId)).size} connections</div>
          </button>
        </div>

        <div style={{ padding: "12px 14px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 24, height: 24, borderRadius: "50%", background: "var(--bg-elev)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 600, color: "var(--fg-dim)" }}>JT</div>
            <div style={{ fontSize: 12, color: "var(--fg)" }}>jess@acmeco.com</div>
          </div>
          <Icon name="settings" size={14} style={{ color: "var(--fg-dim)", cursor: "pointer" }} />
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {children}
      </main>
    </div>
  );
};

const PageHeader = ({ title, sub, right }) => (
  <div style={{ padding: "20px 36px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, position: "sticky", top: 0, zIndex: 10, background: "color-mix(in oklch, var(--bg) 88%, transparent)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em", margin: 0 }}>{title}</h1>
      {sub && <div style={{ fontSize: 13, color: "var(--fg-dim)", marginTop: 4 }}>{sub}</div>}
    </div>
    {right}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard
const Dashboard = ({ go }) => {
  const [graphStyle, setGraphStyle] = React.useState(window.__tweaks?.graph || "force");
  const [view, setView] = React.useState("graph");

  React.useEffect(() => {
    const handler = () => setGraphStyle(window.__tweaks?.graph || "force");
    window.addEventListener("__tweaks_changed", handler);
    return () => window.removeEventListener("__tweaks_changed", handler);
  }, []);

  return (
    <>
      <PageHeader
        title="Dashboard"
        sub={`Welcome back. Last sync ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}.`}
        right={<Button icon={<Icon name="plus" size={13} />} onClick={() => go("connect")}>New connection</Button>}
      />
      <div style={{ padding: 36, display: "flex", flexDirection: "column", gap: 28 }}>
        {/* Stats bar */}
        <Card padding={0}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
            <div style={{ padding: "22px 28px", borderRight: "1px solid var(--border)" }}>
              <Stat label="Active connections" value={MOCK.STATS.activeConnections} hint="+1 this week" />
            </div>
            <div style={{ padding: "22px 28px", borderRight: "1px solid var(--border)" }}>
              <Stat label="Pending escalations" value={MOCK.STATS.pendingEscalations} tone="warn" hint="across 3 partners" />
            </div>
            <div style={{ padding: "22px 28px", borderRight: "1px solid var(--border)" }}>
              <Stat label="Messages today" value={MOCK.STATS.messagesToday.toLocaleString()} hint="+12% vs avg" />
            </div>
            <div style={{ padding: "22px 28px" }}>
              <Stat label="Blocks triggered" value={MOCK.STATS.blocksTriggered} hint="all by exclusion rules" />
            </div>
          </div>
        </Card>

        {/* Connections */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 500, margin: 0, color: "var(--fg)", letterSpacing: "-0.005em" }}>Your network</h2>
            <Tabs tabs={[{ value: "graph", label: "Graph" }, { value: "list", label: "List" }]} value={view} onChange={setView} />
          </div>
          <Card padding={0} style={{ overflow: "hidden" }}>
            {view === "graph" ? <NetworkGraph style={graphStyle} compact go={go} /> : <ConnectionsList go={go} />}
          </Card>
        </div>

        {/* Recent escalations preview */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 500, margin: 0, color: "var(--fg)", letterSpacing: "-0.005em" }}>Recent escalations</h2>
            <Button variant="ghost" size="sm" onClick={() => go("conn-northstar")}>View all <Icon name="arrow" size={12} /></Button>
          </div>
          <Card padding={0}>
            <div>
              {MOCK.ESCALATIONS.slice(0, 4).map((e, i) => {
                const conn = MOCK.CONNECTIONS.find(c => c.id === e.connectionId);
                return (
                  <div key={e.id} style={{ display: "grid", gridTemplateColumns: "180px 1fr 1fr 100px 120px", padding: "14px 24px", borderBottom: i < 3 ? "1px solid var(--border)" : "none", alignItems: "center", gap: 16 }}>
                    <div style={{ fontSize: 13, color: "var(--fg)" }}>{conn?.name}</div>
                    <Mono style={{ color: "var(--accent)" }}>{e.action}</Mono>
                    <Mono style={{ color: "var(--fg)" }}>{e.param}</Mono>
                    <Mono style={{ color: "var(--fg-dim)", fontSize: 11 }}>{e.time}</Mono>
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <Button variant="success" size="sm">Approve</Button>
                      <Button variant="danger" size="sm">Reject</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Agent Card page
const AgentCardPage = ({ go }) => {
  const [view, setView] = React.useState("simple");
  return (
    <>
      <PageHeader
        title="My Agent Card"
        sub={<>Signed <Mono style={{ color: "var(--fg)" }}>ed25519:9f2c…e81b</Mono> · certified Apr 28, 2026</>}
        right={
          <div style={{ display: "flex", gap: 8 }}>
            <Tabs tabs={[{ value: "simple", label: "Simple" }, { value: "dev", label: "Developer" }]} value={view} onChange={setView} />
            <Button variant="outline" icon={<Icon name="refresh" size={13} />}>Re-run onboarding</Button>
          </div>
        }
      />
      <div style={{ padding: 36 }}>
        {view === "simple" ? <AgentCardSimple /> : (
          <>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12, gap: 8 }}>
              <Button variant="outline" size="sm" icon={<Icon name="copy" size={12} />}>Copy JSON</Button>
              <Button variant="outline" size="sm" icon={<Icon name="edit" size={12} />}>Request changes</Button>
            </div>
            <AgentCardDev />
          </>
        )}
      </div>
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Connect (invite send / receive / pending)
const Connect = ({ go }) => {
  const [target, setTarget] = React.useState("");
  const [code, setCode] = React.useState("");
  const [sentCode, setSentCode] = React.useState(null);
  const [validatedInvite, setValidatedInvite] = React.useState(null);

  const sentInvites = [
    { name: "Cascade Wholesalers", email: "ai-ops@cascade.com", date: "2 days ago", code: "CASC-9X7Q-PLAR-2026" },
    { name: "Ferro Logistics", email: "platform@ferro.io", date: "5 days ago", code: "FERR-3M2L-PLAR-2026" },
  ];
  const receivedInvites = [
    { name: "Polaris Retail Group", date: "1 day ago", code: "POLA-8K1J" },
  ];

  return (
    <>
      <PageHeader
        title="Connect"
        sub="Connections are invite-only. Capabilities are private until both sides certify a contract."
      />
      <div style={{ padding: 36, display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {/* Send invite */}
          <Card padding={28}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Icon name="send" size={14} style={{ color: "var(--accent)" }} />
              <h3 style={{ fontSize: 14, fontWeight: 500, margin: 0, letterSpacing: "-0.005em" }}>Send an invite</h3>
            </div>
            <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: "0 0 18px", lineHeight: 1.55 }}>
              Email a partner directly. They get a one-time code; you both negotiate the contract.
            </p>
            <Field label="Email or company name">
              <Input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="ops@partnerco.com" />
            </Field>
            <div style={{ marginTop: 14 }}>
              <Button onClick={() => setSentCode(`INVT-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`)} disabled={!target.trim()} style={{ width: "100%", justifyContent: "center" }}>
                Send invite <Icon name="arrow" size={13} />
              </Button>
            </div>
            {sentCode && (
              <div style={{ marginTop: 16, padding: 14, border: "1px solid color-mix(in oklch, var(--accent) 30%, var(--border))", borderRadius: 6, background: "color-mix(in oklch, var(--accent) 5%, var(--bg))" }}>
                <div style={{ fontSize: 11, color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)", marginBottom: 6 }}>Invite sent · backup code</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Mono style={{ color: "var(--fg)", fontSize: 14 }}>{sentCode}</Mono>
                  <Button size="sm" variant="ghost" icon={<Icon name="copy" size={12} />}>Copy</Button>
                </div>
              </div>
            )}
          </Card>

          {/* Enter code */}
          <Card padding={28}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Icon name="lock" size={14} style={{ color: "var(--accent)" }} />
              <h3 style={{ fontSize: 14, fontWeight: 500, margin: 0, letterSpacing: "-0.005em" }}>Enter an invite code</h3>
            </div>
            <p style={{ fontSize: 13, color: "var(--fg-dim)", margin: "0 0 18px", lineHeight: 1.55 }}>
              Got a code from a partner? Paste it to begin negotiation.
            </p>
            <Field label="Invite code">
              <Input value={code} onChange={(e) => setCode(e.target.value)} mono placeholder="POLA-8K1J-XXXX-XXXX" />
            </Field>
            <div style={{ marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setValidatedInvite({ name: "Polaris Retail Group", agent: "polaris-retail-ai" })} disabled={code.trim().length < 4} style={{ width: "100%", justifyContent: "center" }}>
                Validate code <Icon name="check" size={13} />
              </Button>
            </div>
            {validatedInvite && (
              <div style={{ marginTop: 16, padding: 14, border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg)" }}>
                <div style={{ fontSize: 12, color: "var(--fg-dim)", marginBottom: 8 }}>Code valid. Connection request from:</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 14, color: "var(--fg)", fontWeight: 500 }}>{validatedInvite.name}</div>
                    <Mono style={{ fontSize: 11 }}>{validatedInvite.agent}</Mono>
                  </div>
                  <Button size="sm" onClick={() => go("conn-setup")}>Accept connection</Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Pending invites */}
        <div>
          <h2 style={{ fontSize: 14, fontWeight: 500, margin: "0 0 14px", color: "var(--fg)", letterSpacing: "-0.005em" }}>Pending invites</h2>
          <Card padding={0}>
            <div style={{ padding: "12px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
              <Badge tone="accent">Awaiting your action ({receivedInvites.length})</Badge>
            </div>
            {receivedInvites.map((inv, i) => (
              <div key={inv.code} style={{ display: "grid", gridTemplateColumns: "1fr 200px 100px 220px", padding: "16px 24px", borderBottom: "1px solid var(--border)", alignItems: "center", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 14, color: "var(--fg)" }}>{inv.name}</div>
                  <div style={{ fontSize: 11, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", marginTop: 2 }}>{inv.code}</div>
                </div>
                <div style={{ fontSize: 12, color: "var(--fg-dim)" }}>received {inv.date}</div>
                <Badge tone="warn">Awaiting</Badge>
                <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                  <Button variant="outline" size="sm">Decline</Button>
                  <Button size="sm" onClick={() => go("conn-setup")}>Accept</Button>
                </div>
              </div>
            ))}
            <div style={{ padding: "12px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
              <Badge>Awaiting their response ({sentInvites.length})</Badge>
            </div>
            {sentInvites.map((inv, i) => (
              <div key={inv.code} style={{ display: "grid", gridTemplateColumns: "1fr 200px 100px 220px", padding: "16px 24px", borderBottom: i < sentInvites.length - 1 ? "1px solid var(--border)" : "none", alignItems: "center", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 14, color: "var(--fg)" }}>{inv.name}</div>
                  <Mono style={{ fontSize: 11, marginTop: 2 }}>{inv.code}</Mono>
                </div>
                <div style={{ fontSize: 12, color: "var(--fg-dim)" }}>sent {inv.date}</div>
                <Badge>Pending</Badge>
                <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                  <Button variant="ghost" size="sm" icon={<Icon name="copy" size={12} />}>Copy code</Button>
                  <Button variant="ghost" size="sm">Resend</Button>
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
};

// Reusable list view for connections
const ConnectionsList = ({ go }) => (
  <div>
    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 100px 90px 110px 110px 110px 90px", padding: "12px 24px", borderBottom: "1px solid var(--border)", fontSize: 11, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.06em", gap: 16 }}>
      <div>Partner</div><div>Status</div><div>Rules</div><div>Msgs/wk</div><div>Escalations</div><div>Last activity</div><div></div>
    </div>
    {MOCK.CONNECTIONS.map((c, i) => (
      <div key={c.id} style={{ display: "grid", gridTemplateColumns: "1.4fr 100px 90px 110px 110px 110px 90px", padding: "14px 24px", borderBottom: i < MOCK.CONNECTIONS.length - 1 ? "1px solid var(--border)" : "none", alignItems: "center", fontSize: 13, gap: 16 }}>
        <div>
          <div style={{ color: "var(--fg)" }}>{c.name}</div>
          <Mono style={{ fontSize: 11, marginTop: 2 }}>{c.agent}</Mono>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--fg-dim)", textTransform: "capitalize", fontSize: 12 }}>
          <StatusDot status={c.status} size={6} />{c.status}
        </div>
        <div style={{ color: "var(--fg)", fontFamily: "var(--font-mono)" }}>{c.contracts}</div>
        <div style={{ color: "var(--fg)", fontFamily: "var(--font-mono)" }}>{c.msgs.toLocaleString()}</div>
        <div style={{ color: c.escalations > 0 ? "#FFB84D" : "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>{c.escalations}</div>
        <div style={{ color: "var(--fg-dim)", fontSize: 12 }}>{c.lastActive}</div>
        <div style={{ textAlign: "right" }}>
          <Button variant="ghost" size="sm" onClick={() => go(`conn-${c.id}`)}>View →</Button>
        </div>
      </div>
    ))}
  </div>
);

Object.assign(window, { ProductShell, PageHeader, Dashboard, AgentCardPage, Connect, ConnectionsList });
