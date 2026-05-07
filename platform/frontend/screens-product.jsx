import React from 'react';

const { Button, StatusDot, Badge, Card, Stat, Input, Tabs, Logo, Icon, Mono, Field, ChatMsg, Avatar, AgentCardSimple, AgentCardDev, KV, FallingPattern } = window;

// Logged-in product shell + dashboard, agent card, connect.
// Sidebar nav lives here; pages are routed by the parent App.

const ProductShell = ({ page, go, user, children }) => {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "dashboard" },
    { id: "agent-card", label: "My Agent Card", icon: "card" },
    { id: "connect", label: "Connections", icon: "plug" },
  ];
  const [pendingTotal, setPendingTotal] = React.useState(0);

  React.useEffect(() => {
    if (user?.company_id) {
      fetch(`http://localhost:8001/escalations?company_id=${user.company_id}`)
        .then(res => res.json())
        .then(data => setPendingTotal(data.length))
        .catch(() => {});
    }
  }, [user]);

  const agentCard = user?.agent_card_json ? JSON.parse(user.agent_card_json) : null;
  const companyName = user?.profile?.name || window.localStorage.getItem("an_company") || MOCK.COMPANY.name;
  const agentName = agentCard?.agent?.name || window.localStorage.getItem("an_agent_name") || MOCK.COMPANY.agentName;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)", position: "relative", overflow: "hidden" }}>
      {/* Background Pattern */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.08, pointerEvents: "none", zIndex: 0 }}>
        <FallingPattern color="var(--accent)" backgroundColor="var(--bg)" density={0.3} duration={250} />
      </div>

      <aside style={{
        width: 240, flexShrink: 0,
        borderRight: "1px solid var(--border)",
        display: "flex", flexDirection: "column",
        background: "rgba(8, 8, 10, 0.8)",
        backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
        position: "sticky", top: 0, height: "100vh",
        zIndex: 10,
      }}>
        <div style={{ padding: "20px 18px", borderBottom: "1px solid var(--border)" }}>
          <div onClick={() => go("marketing")} style={{ cursor: "pointer" }}><Logo size={18} /></div>
          <div style={{ marginTop: 14, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg-elev)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, color: "var(--fg)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{companyName}</div>
              <div style={{ fontSize: 10, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{agentName}</div>
              <div style={{ fontSize: 9, color: "var(--accent)", fontFamily: "var(--font-mono)", marginTop: 4, opacity: 0.6 }}>ID: {user?.company_id?.slice(0, 8)}…</div>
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
          <button onClick={() => go("escalations")} style={{
            width: "100%", textAlign: "left", padding: 14, borderRadius: 8,
            background: "rgba(255,255,255,0.03)",
            border: "1px solid var(--border-strong)",
            cursor: "pointer", fontFamily: "inherit", color: "var(--fg)",
            transition: "background 0.15s ease",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <Icon name="bell" size={13} style={{ color: "var(--accent)" }} />
              <span style={{ fontSize: 11, color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)" }}>Escalation inbox</span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 500, color: "var(--fg)", letterSpacing: "-0.02em", marginBottom: 2 }}>{pendingTotal}</div>
            <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>pending items</div>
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

      <main style={{ 
        flex: 1, 
        minWidth: 0, 
        display: "flex", 
        flexDirection: "column", 
        position: "relative", 
        zIndex: 1,
        height: "100vh",
        overflowY: "auto"
      }}>
        {children}
      </main>
    </div>
  );
};

const PageHeader = ({ title, sub, right }) => (
  <div style={{ padding: "20px 36px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, position: "sticky", top: 0, zIndex: 10, background: "rgba(8, 8, 10, 0.75)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em", margin: 0 }}>{title}</h1>
      {sub && <div style={{ fontSize: 13, color: "var(--fg-dim)", marginTop: 4 }}>{sub}</div>}
    </div>
    {right}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard
const Dashboard = ({ go, user }) => {
  const [graphStyle, setGraphStyle] = React.useState(window.__tweaks?.graph || "force");
  const [view, setView] = React.useState("graph");
  const [connections, setConnections] = React.useState([]);
  const [escalations, setEscalations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  const [statsData, setStatsData] = React.useState({ msgs: 0, blocks: 0 });

  React.useEffect(() => {
    const handler = () => setGraphStyle(window.__tweaks?.graph || "force");
    window.addEventListener("__tweaks_changed", handler);
    
    if (user?.company_id) {
      // Fetch dashboard data filtered by user
      Promise.all([
        fetch(`http://localhost:8001/connections?company_id=${user.company_id}`).then(res => res.json()),
        fetch(`http://localhost:8001/escalations?company_id=${user.company_id}`).then(res => res.json()),
        fetch(`http://localhost:8001/stats?company_id=${user.company_id}`).then(res => res.json())
      ]).then(([conns, escas, stats]) => {
        setConnections(conns);
        setEscalations(escas);
        setStatsData(stats);
        setLoading(false);
      }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }

    return () => window.removeEventListener("__tweaks_changed", handler);
  }, [user]);

  const stats = {
    activeConnections: connections.filter(c => c.status === "active").length,
    pendingConnections: connections.filter(c => c.status !== "active").length,
    pendingEscalations: escalations.length,
    messagesToday: statsData.msgs ?? 0, 
    blocksTriggered: statsData.blocks ?? 0 
  };

  return (
    <>
      <PageHeader
        title="Dashboard"
        sub={`Welcome back, ${user?.profile?.name || "User"}. Last sync ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}.`}
        right={<Button icon={<Icon name="plus" size={13} />} onClick={() => go("connect")}>New connection</Button>}
      />
      <div style={{ padding: 36, display: "flex", flexDirection: "column", gap: 28 }}>
        {/* Stats bar */}
        <Card padding={0}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
            <div style={{ padding: "22px 28px", borderRight: "1px solid var(--border)" }}>
              <Stat label="Active connections" value={stats.activeConnections} hint={stats.pendingConnections > 0 ? `${stats.pendingConnections} pending` : "All clear"} />
            </div>
            <div style={{ padding: "22px 28px", borderRight: "1px solid var(--border)" }}>
              <Stat label="Pending escalations" value={stats.pendingEscalations} tone="warn" hint="across the network" />
            </div>
            <div style={{ padding: "22px 28px", borderRight: "1px solid var(--border)" }}>
              <Stat label="Messages today" value={stats.messagesToday.toLocaleString()} hint="Live tracking" />
            </div>
            <div style={{ padding: "22px 28px" }}>
              <Stat label="Blocks triggered" value={stats.blocksTriggered} hint="all by exclusion rules" />
            </div>
          </div>
        </Card>

        {/* Connections */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 500, margin: 0, color: "var(--fg)", letterSpacing: "-0.005em" }}>Your network</h2>
            <Tabs tabs={[{ value: "graph", label: "Graph" }, { value: "list", label: "List" }]} value={view} onChange={setView} />
          </div>
          <Card padding={0}>
            {view === "graph" ? <NetworkGraph style={graphStyle} compact go={go} connections={connections} user={user} /> : <ConnectionsList go={go} connections={connections} user={user} />}
          </Card>
        </div>

        {/* Recent escalations preview */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h2 style={{ fontSize: 14, fontWeight: 500, margin: 0, color: "var(--fg)", letterSpacing: "-0.005em" }}>Recent escalations</h2>
            <Button variant="ghost" size="sm" onClick={() => go("escalations")}>View all <Icon name="arrow" size={12} /></Button>
          </div>
          <Card padding={0}>
            <div>
              {escalations.length === 0 ? (
                <div style={{ padding: 24, textAlign: "center", color: "var(--fg-dim)", fontSize: 13 }}>No pending escalations.</div>
              ) : escalations.slice(0, 4).map((e, i) => {
                return (
                  <div key={e.escalation_id} style={{ display: "grid", gridTemplateColumns: "180px 1fr 1fr 100px 120px", padding: "14px 24px", borderBottom: i < 3 ? "1px solid var(--border)" : "none", alignItems: "center", gap: 16 }}>
                    <div style={{ fontSize: 13, color: "var(--fg)" }}>{e.sender_name}</div>
                    <Mono style={{ color: "var(--accent)" }}>{e.action}</Mono>
                    <Mono style={{ color: "var(--fg)" }}>{e.reason}</Mono>
                    <Mono style={{ color: "var(--fg-dim)", fontSize: 11 }}>Recent</Mono>
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <Button variant="success" size="sm" onClick={() => handleAction(e.escalation_id, "approve")}>Approve</Button>
                      <Button variant="danger" size="sm" onClick={() => handleAction(e.escalation_id, "reject")}>Reject</Button>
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
const AgentCardPage = ({ go, user }) => {
  const [view, setView] = React.useState("simple");
  const agentCard = user?.agent_card_json ? JSON.parse(user.agent_card_json) : null;
  const positions = user?.negotiating_positions || {};

  // Inject positions into agentCard for display if missing
  if (agentCard && !agentCard.negotiating_positions) {
    agentCard.negotiating_positions = positions;
  }

  return (
    <>
      <PageHeader
        title="My Agent Card"
        sub={<>Signed <Mono style={{ color: "var(--fg)" }}>ed25519:9f2c…e81b</Mono> · Live in network</>}
        right={
          <div style={{ display: "flex", gap: 8 }}>
            <Tabs tabs={[{ value: "simple", label: "Simple" }, { value: "dev", label: "Developer" }]} value={view} onChange={setView} />
            <Button variant="outline" icon={<Icon name="refresh" size={13} />} onClick={() => go("wizard")}>Re-run onboarding</Button>
          </div>
        }
      />
      <div style={{ padding: 36 }}>
        {view === "simple" ? <AgentCardSimple data={agentCard} /> : (
          <AgentCardDev data={agentCard} />
        )}
      </div>
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Connect (invite send / receive / pending)
const Connect = ({ go, user }) => {
  const [target, setTarget] = React.useState("");
  const [code, setCode] = React.useState("");
  const [sentCode, setSentCode] = React.useState(null);
  const [validatedInvite, setValidatedInvite] = React.useState(null);
  const [existingConns, setExistingConns] = React.useState([]);

  React.useEffect(() => {
    if (user?.company_id) {
      fetch(`http://localhost:8001/connections?company_id=${user.company_id}`)
        .then(res => res.json())
        .then(data => setExistingConns(data));
    }
  }, [user]);

  const sentInvites = [
    { name: "Cascade Wholesalers", email: "ai-ops@cascade.com", date: "2 days ago", code: "CASC-9X7Q-PLAR-2026" },
  ];
  
  // Filter out Walmart if we are already connected or connecting
  const walmartId = "ea8c6247-7826-4be4-b9a8-f8f51cf6ae76";
  const isWalmartConnected = existingConns.some(c => c.company_a.id === walmartId || c.company_b.id === walmartId);

  const receivedInvites = isWalmartConnected ? [] : [
    { id: walmartId, name: "Walmart", date: "Just now", code: "WALM-8K1J" },
  ];

  const handleAccept = async (partnerId) => {
    try {
      const res = await fetch("http://localhost:8001/connections/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requesting_company_id: user?.company_id, target_company_id: partnerId })
      });
      const data = await res.json();
      if (data.connection_id) {
        // Save connection ID in localStorage for the setup flow
        localStorage.setItem("an_pending_conn_id", data.connection_id);
        go("conn-setup");
      }
    } catch (err) {
      console.error("Failed to create connection:", err);
      go("conn-setup");
    }
  };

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
              Email a partner directly. They get a one-time code; you both align the contract.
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
              <div style={{ marginTop: 16, padding: 14, border: "1px solid rgba(237, 237, 240, 0.15)", borderRadius: 6, background: "rgba(237, 237, 240, 0.03)" }}>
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
              Got a code from a partner? Paste it to begin alignment.
            </p>
            <Field label="Invite code">
              <Input value={code} onChange={(e) => setCode(e.target.value)} mono placeholder="WALM-8K1J-XXXX-XXXX" />
            </Field>
            <div style={{ marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setValidatedInvite({ id: "ea8c6247-7826-4be4-b9a8-f8f51cf6ae76", name: "Walmart", agent: "Walmart Procurement Agent" })} disabled={code.trim().length < 4} style={{ width: "100%", justifyContent: "center" }}>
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
                  <Button size="sm" onClick={() => handleAccept(validatedInvite.id)}>Accept connection</Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Active Connections */}
        <div>
          <h2 style={{ fontSize: 14, fontWeight: 500, margin: "0 0 14px", color: "var(--fg)", letterSpacing: "-0.005em" }}>Your active connections</h2>
          <Card padding={0}>
            <ConnectionsList go={go} connections={existingConns} user={user} />
          </Card>
        </div>

        {/* Tables */}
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
                  <Button size="sm" onClick={() => handleAccept(inv.id)}>Accept</Button>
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
const ConnectionsList = ({ go, connections, user }) => {
  const items = connections && connections.length > 0 ? connections : [];
  
  if (items.length === 0) {
    return <div style={{ padding: 32, textAlign: "center", color: "var(--fg-dim)", fontSize: 13 }}>No active connections found. Start a new one to begin.</div>;
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 100px 90px 110px 110px 110px 90px", padding: "12px 24px", borderBottom: "1px solid var(--border)", fontSize: 11, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.06em", gap: 16 }}>
        <div>Partner</div><div>Status</div><div>Rules</div><div>Msgs/wk</div><div>Escalations</div><div>Last activity</div><div></div>
      </div>
      {items.map((c, i) => {
        const isA = c.company_a.id === user?.company_id;
        const partnerNode = isA ? c.company_b : c.company_a;
        const partner = partnerNode?.profile?.name || "Partner";
        return (
          <div key={c.connection_id} style={{ display: "grid", gridTemplateColumns: "1.4fr 100px 90px 110px 110px 110px 90px", padding: "14px 24px", borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none", alignItems: "center", fontSize: 13, gap: 16 }}>
            <div>
              <div style={{ color: "var(--fg)" }}>{partner}</div>
              <Mono style={{ fontSize: 11, marginTop: 2 }}>{partnerNode?.profile?.industry}</Mono>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--fg-dim)", textTransform: "capitalize", fontSize: 12 }}>
              <StatusDot status={c.status} size={6} />{c.status}
            </div>
            <div style={{ color: "var(--fg)", fontFamily: "var(--font-mono)" }}>6</div>
            <div style={{ color: "var(--fg)", fontFamily: "var(--font-mono)" }}>—</div>
            <div style={{ color: "var(--fg-dim)", fontFamily: "var(--font-mono)" }}>0</div>
            <div style={{ color: "var(--fg-dim)", fontSize: 12 }}>Just now</div>
            <div style={{ textAlign: "right" }}>
              <Button variant="ghost" size="sm" onClick={() => go(`conn-${c.connection_id}`)}>View →</Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
// Graph component with 4 visual styles, switchable
const NetworkGraph = ({ style: graphStyle, compact = false, go, connections, user }) => {
  const [hovered, setHovered] = React.useState(null);
  const [selected, setSelected] = React.useState(null);

  // Use real connections or mock if empty
  const items = connections && connections.length > 0 ? connections : [];
  
  // Transform items to nodes for graph
  const nodes = items.map(c => ({
    id: c.connection_id,
    name: c.company_b?.profile?.name || "Partner",
    agent: c.company_b?.profile?.industry || "Agent",
    status: c.status,
    rules: 6,
    msgs: 0,
    escalations: 0,
    latency: 120,
    lastActive: "Just now"
  }));

  const w = 1000, h = compact ? 360 : 540;
  const cx = w / 2, cy = h / 2;

  // Layout positions
  const positions = React.useMemo(() => {
    const n = nodes.length;
    if (n === 0) return [];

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
      nodes.forEach(node => { if(groups[node.status]) groups[node.status].push(node); else groups.active.push(node); });
      return nodes.map(node => {
        const r = ringMap[node.status] || ringMap.active;
        const group = groups[node.status] || groups.active;
        const idxInRing = group.findIndex(x => x.id === node.id);
        const total = group.length;
        const angle = (idxInRing / total) * Math.PI * 2 - Math.PI / 2;
        return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
      });
    }
    if (graphStyle === "grid") {
      const cols = 3, rows = Math.ceil(nodes.length / cols);
      const gx = compact ? 130 : 180, gy = compact ? 100 : 130;
      return nodes.map((_, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        return { x: cx - ((cols - 1) / 2) * gx + col * gx, y: cy - ((rows - 1) / 2) * gy + row * gy };
      });
    }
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
        <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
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

          {positions.map((p, i) => {
            const node = nodes[i];
            const isHover = hovered === node.id || selected === node.id;
            const color = statusColor(node.status);
            return (
              <line key={`e-${node.id}`} x1={cx} y1={cy} x2={p.x} y2={p.y}
                stroke={isHover ? color : "var(--border-strong)"} strokeWidth={isHover ? 1.5 : 0.7}
                strokeDasharray={node.status === "pending" ? "4 4" : "0"}
                opacity={isHover ? 1 : 0.6}
              />
            );
          })}

          <g>
            <circle cx={cx} cy={cy} r={compact ? 22 : 28} fill="var(--bg-elev)" stroke="var(--accent)" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r={compact ? 4 : 5} fill="var(--accent)" />
            <text x={cx} y={cy + (compact ? 42 : 50)} textAnchor="middle" fill="var(--fg)" fontSize={compact ? 11 : 12} fontFamily="inherit" fontWeight="500">{window.localStorage.getItem("an_company") || user?.profile?.name || "You"}</text>
            <text x={cx} y={cy + (compact ? 56 : 66)} textAnchor="middle" fill="var(--fg-dim)" fontSize={10} fontFamily="var(--font-mono)" letterSpacing="0.06em">YOU</text>
          </g>

          {positions.map((p, i) => {
            const node = nodes[i];
            const isHover = hovered === node.id || selected === node.id;
            const color = statusColor(node.status);
            const r = compact ? 14 : 17;
            return (
              <g key={node.id} style={{ cursor: "pointer", transition: "transform 0.2s ease" }}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => go(`conn-${node.id}`)}
              >
                <circle cx={p.x} cy={p.y} r={r + 6} fill={color} opacity={isHover ? 0.18 : 0} style={{ transition: "opacity 0.15s ease" }} />
                <circle cx={p.x} cy={p.y} r={r} fill="var(--bg-elev)" stroke={color} strokeWidth={isHover ? 2 : 1.2} />
                <circle cx={p.x} cy={p.y} r={compact ? 3.5 : 4} fill={color} />
                <text x={p.x} y={p.y + r + (compact ? 14 : 16)} textAnchor="middle" fill={isHover ? "var(--fg)" : "var(--fg-dim)"} fontSize={compact ? 10.5 : 12} fontFamily="inherit">{node.name}</text>
              </g>
            );
          })}
        </svg>

        <div style={{ position: "absolute", bottom: 16, left: 16, display: "flex", gap: 16, fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--fg-dim)" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}><StatusDot status="active" size={6} />active</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}><StatusDot status="pending" size={6} />pending</span>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Escalation Inbox
const EscalationInbox = ({ user }) => {
  const [items, setItems] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState(null);

  React.useEffect(() => {
    if (user?.company_id) {
      fetch(`http://localhost:8001/escalations?company_id=${user.company_id}`)
        .then(res => res.json())
        .then(data => { setItems(data); setLoading(false); })
        .catch(() => setLoading(false));
    }
  }, [user]);

  const handleAction = async (id, action) => {
    // Approve/Reject logic
    const endpoint = action === "approve" ? "approve" : "reject";
    try {
      const res = await fetch(`http://localhost:8001/escalations/${id}/${endpoint}`, { method: "POST" });
      if (res.ok) {
        setItems(prev => prev.filter(i => i.escalation_id !== id));
        setSelected(null);
      }
    } catch (e) { console.error(e); }
  };

  return (
    <>
      <PageHeader title="Escalation Inbox" sub="Human-in-the-loop review queue for agent messages." />
      <div style={{ padding: 36, display: "flex", gap: 24, height: "calc(100vh - 82px)", overflow: "hidden" }}>
        {/* List */}
        <Card padding={0} style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ flex: 1, overflowY: "auto" }}>
            {items.length === 0 ? (
              <div style={{ padding: 64, textAlign: "center", color: "var(--fg-dim)" }}>
                <Icon name="check" size={32} style={{ opacity: 0.2, marginBottom: 16 }} />
                <div style={{ fontSize: 15 }}>No pending escalations.</div>
              </div>
            ) : (
              items.map((it) => (
                <div key={it.escalation_id} onClick={() => setSelected(it)} style={{
                  padding: "16px 20px", borderBottom: "1px solid var(--border)", cursor: "pointer",
                  background: selected?.escalation_id === it.escalation_id ? "rgba(var(--accent-rgb), 0.08)" : "transparent",
                  transition: "background 0.15s ease"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <Badge tone="warn">{it.action}</Badge>
                    <Mono style={{ fontSize: 10 }}>{it.escalation_id.slice(0, 8)}</Mono>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--fg)", fontWeight: 500 }}>{it.reason}</div>
                  <div style={{ fontSize: 11, color: "var(--fg-dim)", marginTop: 6 }}>Triggered just now</div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Detail view */}
        <Card padding={28} style={{ width: 440, display: "flex", flexDirection: "column", gap: 20 }}>
          {selected ? (
            <>
              <div>
                <Mono style={{ fontSize: 10, color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Escalation Detail</Mono>
                <h3 style={{ fontSize: 18, fontWeight: 500, margin: "8px 0 4px" }}>Review needed for '{selected.action}'</h3>
                <div style={{ fontSize: 13, color: "var(--fg-dim)", lineHeight: 1.5 }}>
                  The agent attempted to {selected.reason.toLowerCase()}. This violates the threshold you set for Walmart.
                </div>
              </div>

              <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)", borderRadius: 8, padding: 16 }}>
                <Mono style={{ fontSize: 9, color: "var(--fg-dim)", textTransform: "uppercase", marginBottom: 10, display: "block" }}>Proposed Message Payload</Mono>
                <pre style={{ margin: 0, fontSize: 12, color: "var(--fg)", fontFamily: "var(--font-mono)", whiteSpace: "pre-wrap" }}>
                  {JSON.stringify(selected.payload, null, 2)}
                </pre>
              </div>

              <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                   <Button variant="success" onClick={() => handleAction(selected.escalation_id, "approve")}>Approve</Button>
                   <Button variant="danger" onClick={() => handleAction(selected.escalation_id, "reject")}>Reject</Button>
                </div>
                <Button variant="outline" icon={<Icon name="edit" size={13} />}>Modify payload</Button>
                <Button variant="ghost" icon={<Icon name="chat" size={13} />}>Message Walmart Associate</Button>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "var(--fg-dim)", fontSize: 13 }}>
              Select an item to review and take action.
            </div>
          )}
        </Card>
      </div>
    </>
  );
};

Object.assign(window, { ProductShell, PageHeader, Dashboard, AgentCardPage, Connect, ConnectionsList, NetworkGraph, EscalationInbox });
