import React from 'react';

// Mock data for the prototype.

const COMPANY = {
  name: "Acme Logistics",
  agentName: "acme-ops-v2",
  endpoint: "https://agent.acmeco.com/api",
  inviteCode: "ACME-7K9X-PLZA-2026",
};

const AGENT_CARD_SIMPLE = [
  {
    name: "approve_order",
    summary: "Reviews incoming purchase orders and approves them within set thresholds.",
    sensitivity: "Medium",
    threshold: "Escalates orders above $10,000 USD",
    exclusions: ["Hazardous materials", "International shipments"],
  },
  {
    name: "inventory_check",
    summary: "Returns real-time stock counts for SKUs in the connected warehouse.",
    sensitivity: "Low",
    threshold: "Returns aggregate counts only; never SKU-level cost data",
    exclusions: ["Customer order data", "Forecast figures"],
  },
  {
    name: "shipment_coordination",
    summary: "Schedules outbound shipments with logistics partners.",
    sensitivity: "Medium",
    threshold: "Escalates shipments over 5,000 lbs or > $25,000 declared value",
    exclusions: ["Refrigerated freight"],
  },
  {
    name: "order_quoting",
    summary: "Generates price quotes based on volume + terms.",
    sensitivity: "Low",
    threshold: "Quotes valid 24h, max discount 15%",
    exclusions: ["Custom-manufactured goods"],
  },
];

const AGENT_CARD_JSON = {
  agent_id: "acme-ops-v2",
  endpoint: "https://agent.acmeco.com/api",
  version: "2.4.1",
  capabilities: AGENT_CARD_SIMPLE.map((c) => ({
    name: c.name,
    sensitivity: c.sensitivity.toLowerCase(),
    threshold: c.threshold,
    exclusions: c.exclusions,
  })),
  signature: "ed25519:9f2c…e81b",
  certified_at: "2026-04-28T14:22:11Z",
};

const CONNECTIONS = [
  { id: "northstar", name: "Northstar Components", agent: "northstar-procure", status: "active", contracts: 8, msgs: 1247, escalations: 3, latency: 142, lastActive: "2m ago", since: "2026-03-12" },
  { id: "kestrel", name: "Kestrel Manufacturing", agent: "kestrel-supply-v1", status: "active", contracts: 12, msgs: 4108, escalations: 1, latency: 98, lastActive: "just now", since: "2026-02-04" },
  { id: "ironwood", name: "Ironwood Freight", agent: "ironwood-dispatch", status: "active", contracts: 6, msgs: 612, escalations: 0, latency: 211, lastActive: "14m ago", since: "2026-04-21" },
  { id: "polaris", name: "Polaris Retail Group", agent: "polaris-retail-ai", status: "pending", contracts: 0, msgs: 0, escalations: 0, latency: 0, lastActive: "—", since: "—" },
  { id: "verdant", name: "Verdant Distributors", agent: "verdant-orders", status: "active", contracts: 9, msgs: 2891, escalations: 2, latency: 124, lastActive: "1h ago", since: "2026-01-18" },
  { id: "harbor", name: "Harbor Industrial", agent: "harbor-procure-v3", status: "suspended", contracts: 4, msgs: 0, escalations: 0, latency: 0, lastActive: "3d ago", since: "2026-02-28" },
  { id: "meridian", name: "Meridian Parts Co", agent: "meridian-agent", status: "active", contracts: 7, msgs: 1832, escalations: 0, latency: 156, lastActive: "8m ago", since: "2026-03-30" },
];

const ESCALATIONS = [
  { id: "e1", connectionId: "northstar", action: "approve_order", param: "amount: $81,400", reason: "Amount exceeds $50,000 threshold", time: "4m ago", payload: { order_id: "PO-44812", supplier: "Northstar Components", amount: 81400, currency: "USD", line_items: 23, requested_by: "northstar-procure" } },
  { id: "e2", connectionId: "kestrel", action: "shipment_coordination", param: "weight: 6,200 lbs", reason: "Weight exceeds 5,000 lbs threshold", time: "12m ago", payload: { shipment_id: "SHP-9921", origin: "Kestrel-WI", destination: "Acme-DC2", weight_lbs: 6200, declared_value: 18400 } },
  { id: "e3", connectionId: "verdant", action: "approve_order", param: "amount: $54,200", reason: "Amount exceeds $50,000 threshold", time: "1h ago", payload: { order_id: "PO-44801", supplier: "Verdant Distributors", amount: 54200, currency: "USD", line_items: 8 } },
  { id: "e4", connectionId: "verdant", action: "order_quoting", param: "discount: 22%", reason: "Discount exceeds 15% policy ceiling", time: "2h ago", payload: { quote_id: "Q-7720", discount_pct: 22, base_total: 41200 } },
  { id: "e5", connectionId: "northstar", action: "approve_order", param: "amount: $63,800", reason: "Amount exceeds $50,000 threshold", time: "3h ago", payload: { order_id: "PO-44788", amount: 63800, currency: "USD" } },
  { id: "e6", connectionId: "northstar", action: "shipment_coordination", param: "haz_class: 3", reason: "Hazardous materials excluded by capability", time: "5h ago", payload: { shipment_id: "SHP-9918", haz_class: 3, contents: "flammable_liquids" } },
];

const ACTIVITY = [
  { ts: "14:32:08", action: "approve_order", outcome: "ESCALATED", summary: "PO-44812 · $81,400 · Northstar", rule: "threshold:approve_order:50000" },
  { ts: "14:31:02", action: "inventory_check", outcome: "FORWARDED", summary: "SKU-AX-22 · count requested", rule: null },
  { ts: "14:29:57", action: "approve_order", outcome: "FORWARDED", summary: "PO-44811 · $4,200 · Northstar", rule: null },
  { ts: "14:28:11", action: "shipment_coordination", outcome: "FORWARDED", summary: "SHP-9920 · 1,800 lbs", rule: null },
  { ts: "14:27:44", action: "order_quoting", outcome: "FORWARDED", summary: "Q-7728 · 8% discount", rule: null },
  { ts: "14:24:19", action: "approve_order", outcome: "BLOCKED", summary: "PO-44810 · ammunition · excluded", rule: "exclusion:hazmat" },
  { ts: "14:21:50", action: "inventory_check", outcome: "FORWARDED", summary: "SKU-BB-71 · count requested", rule: null },
  { ts: "14:18:33", action: "approve_order", outcome: "FORWARDED", summary: "PO-44809 · $9,900 · Northstar", rule: null },
];

const STATS = {
  activeConnections: 5,
  pendingEscalations: 6,
  messagesToday: 4127,
  blocksTriggered: 11,
};

window.MOCK = { COMPANY, AGENT_CARD_SIMPLE, AGENT_CARD_JSON, CONNECTIONS, ESCALATIONS, ACTIVITY, STATS };
