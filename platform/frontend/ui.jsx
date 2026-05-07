import React from 'react';

// Shared UI primitives for AgentNetwork.
// Dark, technical, monospace-accented. All components leverage CSS vars
// --bg, --bg-elev, --border, --fg, --fg-dim, --accent, --accent-fg.

const Button = ({ children, variant = "primary", size = "md", icon, onClick, disabled, style, type = "button", className = "" }) => {
  const sizes = {
    sm: { padding: "6px 12px", fontSize: 12, height: 28 },
    md: { padding: "9px 16px", fontSize: 13, height: 36 },
    lg: { padding: "12px 22px", fontSize: 14, height: 44 },
  };
  const variants = {
    primary: { background: "var(--accent)", color: "var(--accent-fg)", border: "1px solid var(--accent)" },
    secondary: { background: "var(--bg-elev)", color: "var(--fg)", border: "1px solid var(--border)" },
    ghost: { background: "transparent", color: "var(--fg)", border: "1px solid transparent" },
    outline: { background: "transparent", color: "var(--fg)", border: "1px solid var(--border)" },
    danger: { background: "transparent", color: "#ff7a7a", border: "1px solid rgba(255,122,122,0.3)" },
    success: { background: "transparent", color: "#7CFF6B", border: "1px solid rgba(124,255,107,0.3)" },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        ...sizes[size],
        ...variants[variant],
        borderRadius: 6,
        fontFamily: "inherit",
        fontWeight: 500,
        letterSpacing: "-0.005em",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.4 : 1,
        transition: "transform 0.08s ease, opacity 0.15s ease, background 0.15s ease",
        whiteSpace: "nowrap",
        ...style,
      }}
      onMouseDown={(e) => !disabled && (e.currentTarget.style.transform = "translateY(1px)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "")}
    >
      {icon}
      {children}
    </button>
  );
};

const StatusDot = ({ status, size = 8 }) => {
  const colors = {
    active: "#7CFF6B",
    pending: "#FFB84D",
    suspended: "#FF6B6B",
    online: "#7CFF6B",
    offline: "var(--fg-dim)",
  };
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        background: colors[status] || colors.offline,
        boxShadow: `0 0 ${size}px ${colors[status] || colors.offline}`,
        flexShrink: 0,
      }}
    />
  );
};

const Badge = ({ children, tone = "neutral", style }) => {
  const tones = {
    neutral: { background: "rgba(255,255,255,0.04)", color: "var(--fg-dim)", border: "1px solid var(--border)" },
    accent: { background: "color-mix(in oklch, var(--accent) 10%, transparent)", color: "var(--accent)", border: "1px solid color-mix(in oklch, var(--accent) 30%, transparent)" },
    success: { background: "rgba(124,255,107,0.08)", color: "#7CFF6B", border: "1px solid rgba(124,255,107,0.2)" },
    warn: { background: "rgba(255,184,77,0.08)", color: "#FFB84D", border: "1px solid rgba(255,184,77,0.2)" },
    danger: { background: "rgba(255,107,107,0.08)", color: "#FF6B6B", border: "1px solid rgba(255,107,107,0.2)" },
    mono: { background: "transparent", color: "var(--fg-dim)", border: "1px solid var(--border)", fontFamily: "var(--font-mono)" },
  };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "2px 8px",
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 500,
        letterSpacing: "0.02em",
        textTransform: "uppercase",
        ...tones[tone],
        ...style,
      }}
    >
      {children}
    </span>
  );
};

const Card = ({ children, style, padding = 20, hover, onClick }) => (
  <div
    onClick={onClick}
    style={{
      background: "rgba(16, 16, 19, 0.85)",
      backdropFilter: "blur(16px) saturate(1.1)",
      WebkitBackdropFilter: "blur(16px) saturate(1.1)",
      border: "1px solid var(--border)",
      borderRadius: 12,
      padding,
      transition: "border-color 0.15s ease, background 0.15s ease, transform 0.1s ease",
      cursor: onClick ? "pointer" : "default",
      ...style,
    }}
    onMouseEnter={hover ? (e) => { e.currentTarget.style.borderColor = "var(--border-strong)"; e.currentTarget.style.background = "rgba(20, 20, 24, 0.9)"; } : undefined}
    onMouseLeave={hover ? (e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "rgba(16, 16, 19, 0.85)"; } : undefined}
  >
    {children}
  </div>
);

const Stat = ({ label, value, hint, tone = "neutral" }) => {
  const valueColor = tone === "accent" ? "var(--accent)" : tone === "warn" ? "#FFB84D" : "var(--fg)";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)" }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 500, color: valueColor, letterSpacing: "-0.02em", lineHeight: 1 }}>{value}</div>
      {hint && <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>{hint}</div>}
    </div>
  );
};

const Input = ({ value, onChange, placeholder, type = "text", style, autoFocus, onKeyDown, mono }) => (
  <input
    type={type}
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    autoFocus={autoFocus}
    onKeyDown={onKeyDown}
    style={{
      width: "100%",
      background: "var(--bg)",
      border: "1px solid var(--border)",
      borderRadius: 6,
      padding: "10px 14px",
      color: "var(--fg)",
      fontFamily: mono ? "var(--font-mono)" : "inherit",
      fontSize: 14,
      outline: "none",
      transition: "border-color 0.15s ease",
      ...style,
    }}
    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--accent)")}
    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
  />
);

const Tabs = ({ tabs, value, onChange }) => (
  <div style={{ display: "inline-flex", padding: 3, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 7 }}>
    {tabs.map((t) => (
      <button
        key={t.value}
        onClick={() => onChange(t.value)}
        style={{
          padding: "6px 14px",
          fontSize: 12,
          fontWeight: 500,
          background: value === t.value ? "var(--bg-elev)" : "transparent",
          color: value === t.value ? "var(--fg)" : "var(--fg-dim)",
          border: "none",
          borderRadius: 5,
          cursor: "pointer",
          fontFamily: "inherit",
          transition: "all 0.15s ease",
          letterSpacing: "0.005em",
        }}
      >
        {t.label}
      </button>
    ))}
  </div>
);

const Logo = ({ size = 22 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="2.5" fill="var(--accent)" />
      <circle cx="4" cy="4" r="1.5" fill="var(--fg)" opacity="0.6" />
      <circle cx="20" cy="4" r="1.5" fill="var(--fg)" opacity="0.6" />
      <circle cx="4" cy="20" r="1.5" fill="var(--fg)" opacity="0.6" />
      <circle cx="20" cy="20" r="1.5" fill="var(--fg)" opacity="0.6" />
      <line x1="12" y1="12" x2="4" y2="4" stroke="var(--fg-dim)" strokeWidth="0.6" />
      <line x1="12" y1="12" x2="20" y2="4" stroke="var(--fg-dim)" strokeWidth="0.6" />
      <line x1="12" y1="12" x2="4" y2="20" stroke="var(--fg-dim)" strokeWidth="0.6" />
      <line x1="12" y1="12" x2="20" y2="20" stroke="var(--fg-dim)" strokeWidth="0.6" />
    </svg>
    <span style={{ fontWeight: 600, fontSize: size * 0.7, letterSpacing: "-0.02em" }}>AgentNetwork</span>
  </div>
);

// Icons (inline SVG, 16×16 by default)
const Icon = ({ name, size = 16, style }) => {
  const paths = {
    dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
    card: "M3 7h18v12H3zM3 11h18M7 15h6",
    plug: "M9 2v4M15 2v4M7 6h10v6a5 5 0 0 1-10 0zM12 17v5",
    network: "M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 17a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM19 17a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM10 12l-3 3M14 12l3 3",
    bell: "M6 8a6 6 0 0 1 12 0v5l1.5 3h-15L6 13zM10 19a2 2 0 0 0 4 0",
    plus: "M12 5v14M5 12h14",
    arrow: "M5 12h14M13 5l7 7-7 7",
    check: "M5 13l4 4L19 7",
    x: "M6 6l12 12M18 6L6 18",
    copy: "M9 9h11v11H9zM5 5h11v3M5 5v11h3",
    chev: "M9 6l6 6-6 6",
    chev_d: "M6 9l6 6 6-6",
    user: "M4 21a8 8 0 0 1 16 0M12 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z",
    send: "M22 2L11 13M22 2l-7 20-4-9-9-4z",
    edit: "M4 20h4l11-11-4-4L4 16zM14 6l4 4",
    refresh: "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5",
    search: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM21 21l-5-5",
    settings: "M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
    lock: "M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4",
    log: "M3 6h18M3 12h18M3 18h18",
    chat: "M21 12a9 9 0 1 1-4-7.5L21 4l-1 4.5A9 9 0 0 1 21 12z",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d={paths[name]} />
    </svg>
  );
};

// Mono label for kbd-like inline text
const Mono = ({ children, style }) => (
  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.92em", color: "var(--fg-dim)", ...style }}>{children}</span>
);

const Field = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <label style={{ fontSize: 11, color: "var(--fg-dim)", textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "var(--font-mono)" }}>{label}</label>
    {children}
  </div>
);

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
    <div style={{ alignSelf: "flex-end", maxWidth: "75%", background: "rgba(237, 237, 240, 0.15)", border: "1px solid rgba(237, 237, 240, 0.3)", borderRadius: 10, padding: "10px 14px", color: "var(--fg)", fontSize: 14, lineHeight: 1.5 }}>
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

const KV = ({ label, children }) => (
  <div style={{ display: "flex", gap: 8 }}>
    <span style={{ minWidth: 78, color: "var(--fg-dim)", fontFamily: "var(--font-mono)", textTransform: "uppercase", fontSize: 10, letterSpacing: "0.06em", paddingTop: 2 }}>{label}</span>
    <span style={{ color: "var(--fg)", flex: 1, lineHeight: 1.5 }}>{children}</span>
  </div>
);

const AgentCardSimple = ({ data }) => {
  const items = data?.capabilities || MOCK.AGENT_CARD_SIMPLE;
  const positions = data?.negotiating_positions || {};

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      {items.map((c) => {
        const name = c.name;
        const sensitivity = c.data_sensitivity || c.sensitivity;
        const summary = c.description || c.summary;
        const pos = positions[name] || {};
        const threshold = pos.threshold || c.threshold || "—";
        const exclusions = pos.exclusions || (Array.isArray(c.exclusions) ? c.exclusions.join(", ") : c.exclusions) || "—";

        return (
          <Card key={name} hover>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <Mono style={{ color: "var(--fg)", fontSize: 13, fontWeight: 500 }}>{name}</Mono>
              <Badge tone={sensitivity?.toLowerCase() === "low" ? "success" : sensitivity?.toLowerCase() === "medium" ? "warn" : "danger"}>{sensitivity}</Badge>
            </div>
            <div style={{ fontSize: 13, color: "var(--fg-dim)", lineHeight: 1.55, marginBottom: 14 }}>{summary}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12 }}>
              <KV label="Threshold">{threshold}</KV>
              <KV label="Excludes">{exclusions}</KV>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

const AgentCardDev = ({ data }) => (
  <Card padding={0} style={{ overflow: "hidden", background: "var(--bg)" }}>
    <pre style={{ margin: 0, padding: 24, fontSize: 12.5, lineHeight: 1.6, fontFamily: "var(--font-mono)", color: "var(--fg)", overflow: "auto" }}>
{JSON.stringify(data || MOCK.AGENT_CARD_JSON, null, 2)}
    </pre>
  </Card>
);

Object.assign(window, { Button, StatusDot, Badge, Card, Stat, Input, Tabs, Logo, Icon, Mono, Field, ChatMsg, Avatar, AgentCardSimple, AgentCardDev, KV });
