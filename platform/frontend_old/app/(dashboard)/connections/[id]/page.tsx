"use client";

import { useState } from "react";
import { 
  ArrowLeft, 
  Activity, 
  MessageSquareWarning, 
  ShieldAlert, 
  Clock,
  ExternalLink,
  ChevronDown,
  Check,
  X,
  Edit2,
  MessageCircle,
  ChevronRight,
  ShieldCheck,
  Zap,
  Cpu
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useParams } from "next/navigation";

const mockEscalations = [
  {
    id: "esc-1",
    action: "approve_order",
    parameter: "amount: $81,000",
    reason: "Amount exceeds $50,000 threshold",
    time: "4m ago",
    payload: {
      envelope: { action: "approve_order", parameters: { amount: 81000, quantity: 45, sku: "ACM-HUB-003" } },
      message: "Please approve this 45-unit IoT Hub order at $1,800 each."
    }
  }
];

const mockActivity = [
  { id: 1, time: "10:42 AM", action: "check_inventory", outcome: "FORWARDED", params: "sku: ACM-TEMP-001" },
  { id: 2, time: "10:40 AM", action: "approve_order", outcome: "ESCALATED", params: "amount: $81,000" },
  { id: 3, time: "10:35 AM", action: "get_product_catalog", outcome: "FORWARDED", params: "category: sensors" },
  { id: 4, time: "09:12 AM", action: "approve_order", outcome: "BLOCKED", params: "vendor_verified: false" },
];

export default function ConnectionDetailPage() {
  const { id } = useParams();
  const name = typeof id === 'string' ? id.charAt(0).toUpperCase() + id.slice(1) : 'Partner';
  
  const [activeEscalation, setActiveEscalation] = useState<string | null>("esc-1");

  return (
    <div className="space-y-12 animate-fade-in selection:bg-brand-500 selection:text-white">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="flex items-center gap-6">
          <Link href="/connections" className="p-3 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all active:scale-95 group">
            <ArrowLeft className="w-5 h-5 text-white/40 group-hover:text-white" />
          </Link>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-5xl font-black text-white uppercase italic tracking-tighter">{name}</h1>
              <span className="px-3 py-1 bg-green-500/10 text-green-500 text-[10px] font-black uppercase tracking-[0.2em] border border-green-500/20 rounded-full">Active Sync</span>
            </div>
            <p className="text-white/30 font-bold text-[10px] uppercase tracking-[0.3em]">Protocol Link established May 4, 2026</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button className="dovetail-button-secondary border-rose-500/20 text-rose-500 hover:bg-rose-500/10">Suspend Node</button>
          <button className="dovetail-button-primary">View Capability Contract</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
        {/* Main Terminal Area */}
        <div className="lg:col-span-3 space-y-12">
          
          {/* Telemetry Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: "Bilateral Events", value: "842", icon: Activity, color: "text-brand-500" },
              { label: "Active Escalations", value: "1", icon: MessageSquareWarning, color: "text-amber-500" },
              { label: "Blocked Vectors", value: "4", icon: ShieldAlert, color: "text-rose-500" },
              { label: "Protocol Latency", value: "142ms", icon: Clock, color: "text-blue-500" },
            ].map((s) => (
              <div key={s.label} className="dovetail-card p-6 space-y-3">
                <span className="text-[9px] font-black uppercase tracking-[0.3em] text-white/20">{s.label}</span>
                <div className="flex items-center justify-between">
                  <span className={cn("text-2xl font-black tabular-nums", s.color)}>{s.value}</span>
                  <s.icon className={cn("w-4 h-4 opacity-50", s.color)} />
                </div>
              </div>
            ))}
          </div>

          {/* Escalation Console */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h2 className="text-xl font-black text-white uppercase italic tracking-tighter flex items-center gap-3">
                <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                Escalation Console
              </h2>
              <span className="bg-amber-500/10 text-amber-500 text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full border border-amber-500/20">Action Required</span>
            </div>

            {mockEscalations.map((esc) => (
              <div key={esc.id} className="dovetail-card overflow-hidden border-amber-500/20 bg-amber-500/[0.02]">
                <div 
                  className="p-6 flex items-center justify-between cursor-pointer hover:bg-white/[0.02] transition-all"
                  onClick={() => setActiveEscalation(activeEscalation === esc.id ? null : esc.id)}
                >
                  <div className="flex items-center gap-6">
                    <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/20">
                      <MessageSquareWarning className="w-6 h-6 text-amber-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-black text-white uppercase tracking-tighter">{esc.action}</span>
                        <span className="text-white/20 font-black">·</span>
                        <span className="text-xs font-bold text-brand-400 uppercase tracking-widest bg-brand-500/10 px-2 py-0.5 rounded-md">{esc.parameter}</span>
                      </div>
                      <p className="text-sm text-amber-500/60 font-medium tracking-tight mt-1">{esc.reason}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">{esc.time}</span>
                    <ChevronDown className={cn("w-5 h-5 text-white/20 transition-transform duration-500", activeEscalation === esc.id && "rotate-180 text-white")} />
                  </div>
                </div>

                {activeEscalation === esc.id && (
                  <div className="p-10 border-t border-white/5 bg-black/40 space-y-10 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                      <div className="space-y-4">
                        <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20">Protocol Message</span>
                        <div className="p-6 bg-white/[0.03] border border-white/5 rounded-[24px] text-lg italic text-white/70 leading-relaxed tracking-tight">
                          "{esc.payload.message}"
                        </div>
                      </div>
                      <div className="space-y-4">
                        <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20">Bilateral Payload</span>
                        <div className="rounded-[24px] bg-slate-900 border border-white/5 p-8 relative overflow-hidden font-mono text-sm leading-relaxed">
                          <pre className="text-brand-300 relative z-10">
                            {JSON.stringify(esc.payload.envelope.parameters, null, 2)}
                          </pre>
                          <div className="absolute top-0 right-0 p-4 opacity-5"><Activity className="w-24 h-24" /></div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-6">
                      <button className="bg-white text-black px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-3 hover:bg-gray-200 transition-all shadow-[0_20px_50px_rgba(255,255,255,0.1)] active:scale-95">
                        <Check className="w-5 h-5" /> Approve Event
                      </button>
                      <button className="bg-white/5 text-rose-500 border border-rose-500/20 px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-3 hover:bg-rose-500/10 transition-all active:scale-95">
                        <X className="w-5 h-5" /> Reject
                      </button>
                      <button className="dovetail-button-secondary py-4 rounded-2xl flex items-center gap-3">
                        <Edit2 className="w-4 h-4" /> Modify Logic
                      </button>
                      <button className="dovetail-button-secondary py-4 rounded-2xl flex items-center gap-3">
                        <MessageCircle className="w-4 h-4" /> Direct Reply
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Activity Logs */}
          <div className="space-y-6">
            <h2 className="text-xl font-black text-white uppercase italic tracking-tighter border-b border-white/5 pb-4">Activity Logs</h2>
            <div className="dovetail-card overflow-hidden bg-white/[0.01]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/5 text-[10px] font-black uppercase tracking-[0.4em] text-white/30 border-b border-white/5">
                    <th className="px-8 py-5">Timestamp</th>
                    <th className="px-8 py-5">Protocol Event</th>
                    <th className="px-8 py-5">Outcome</th>
                    <th className="px-8 py-5">Metadata Summary</th>
                    <th className="px-8 py-5"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {mockActivity.map((row) => (
                    <tr key={row.id} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="px-8 py-6 text-xs font-bold text-white/30 tracking-widest">{row.time}</td>
                      <td className="px-8 py-6 text-sm font-black text-white uppercase italic tracking-tighter">{row.action}</td>
                      <td className="px-8 py-6">
                        <span className={cn(
                          "text-[9px] font-black px-3 py-1 rounded-full border tracking-widest",
                          row.outcome === "FORWARDED" ? "bg-green-500/10 text-green-500 border-green-500/20" :
                          row.outcome === "ESCALATED" ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                          "bg-rose-500/10 text-rose-500 border-rose-500/20"
                        )}>
                          {row.outcome}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-xs font-bold text-white/30 uppercase tracking-widest truncate max-w-[250px]">{row.params}</td>
                      <td className="px-8 py-6 text-right">
                        <button className="text-white/20 group-hover:text-brand-500 transition-all p-2">
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="w-full py-6 text-[10px] font-black uppercase tracking-[0.4em] text-white/20 hover:text-white transition-all">
              Ingest more telemetry
            </button>
          </div>
        </div>

        {/* Sidebar Intelligence */}
        <div className="space-y-8">
          <div className="dovetail-card p-8 space-y-10 bg-white/[0.02]">
            <div className="space-y-6">
              <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-brand-500">Node Identifier</span>
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 bg-blue-600 rounded-[28px] flex items-center justify-center text-white font-black text-3xl shadow-2xl">
                  {name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter">{name}</h3>
                  <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest mt-1">Enterprise Protocol</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-8 border-t border-white/5">
              <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">Governance Mode</span>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-green-500/10 rounded-xl flex items-center justify-center border border-green-500/20">
                   <ShieldCheck className="w-4 h-4 text-green-500" />
                </div>
                <span className="text-sm font-black text-white uppercase tracking-tighter">ZDR Infrastructure</span>
              </div>
              <p className="text-xs text-white/30 font-medium leading-relaxed">Encrypted ephemeral processing active. Message content is not retained by the central terminal.</p>
            </div>

            <div className="space-y-6 pt-8 border-t border-white/5">
              <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">Contract Logic</span>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-white/30 uppercase">Active Rules</span>
                  <span className="text-sm font-black text-white">12 Nodes</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-white/30 uppercase">Last Amend</span>
                  <span className="text-sm font-black text-white italic">05.05.26</span>
                </div>
              </div>
              <button className="w-full mt-2 py-3 text-[10px] font-black text-brand-400 bg-brand-500/10 hover:bg-brand-500/20 transition-all flex items-center justify-center gap-3 rounded-xl uppercase tracking-widest">
                Edit Contract Logic <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Health Telemetry */}
          <div className="dovetail-card p-8 bg-slate-900/50 border-dashed border-white/10 relative overflow-hidden group">
            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between">
                 <h4 className="text-[10px] font-black text-white uppercase tracking-[0.4em]">Health Sync</h4>
                 <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              </div>
              <p className="text-xs text-white/30 font-medium leading-relaxed">Terminal heartbeat synchronized 142ms ago. Sync established at 200 OK.</p>
              <div className="w-full h-1 bg-white/5 mt-4 rounded-full overflow-hidden">
                <div className="w-[98%] h-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)]" />
              </div>
            </div>
            <Cpu className="absolute -bottom-6 -right-6 w-20 h-20 text-white/[0.02] -rotate-12 group-hover:scale-110 transition-transform" />
          </div>
        </div>
      </div>
    </div>
  );
}
