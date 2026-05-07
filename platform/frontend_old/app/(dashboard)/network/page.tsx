"use client";

import { useState } from "react";
import { 
  Network, 
  Grid, 
  List as ListIcon, 
  Plus,
  ArrowUpRight,
  MoreVertical,
  Zap,
  ShieldCheck,
  Globe,
  Cpu,
  Layers,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

const connections = [
  { id: "walmart", name: "Walmart", status: "Active", rules: 12, messages: 5821, x: 200, y: 150, color: "bg-blue-500", icon: ShieldCheck },
  { id: "smallshop", name: "SmallShop", status: "Active", rules: 4, messages: 1242, x: -180, y: -120, color: "bg-green-500", icon: Globe },
  { id: "freightco", name: "FreightCo", status: "Active", rules: 8, messages: 2441, x: -250, y: 100, color: "bg-purple-500", icon: Activity },
  { id: "target", name: "Target Corp", status: "Pending", rules: 0, messages: 0, x: 150, y: -180, color: "bg-rose-400", icon: Cpu },
];

export default function NetworkPage() {
  const [view, setView] = useState<"graph" | "list">("graph");

  return (
    <div className="space-y-12 animate-fade-in selection:bg-brand-500 selection:text-white">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic">Network Protocol</h1>
          <p className="text-white/40 font-medium text-sm tracking-widest uppercase">Autonomous Bilateral Mapping</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 backdrop-blur-xl">
            <button 
              onClick={() => setView("graph")}
              className={cn(
                "p-2 rounded-lg transition-all",
                view === "graph" ? "bg-white text-black shadow-lg" : "text-white/40 hover:text-white"
              )}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setView("list")}
              className={cn(
                "p-2 rounded-lg transition-all",
                view === "list" ? "bg-white text-black shadow-lg" : "text-white/40 hover:text-white"
              )}
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
          <Link href="/connect" className="dovetail-button-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Node
          </Link>
        </div>
      </div>

      {/* View Content */}
      <div className="min-h-[700px] dovetail-card relative overflow-hidden bg-slate-900/40 dovetail-grid border-white/5">
        
        {view === "graph" ? (
          <div className="absolute inset-0 flex items-center justify-center animate-fade-in">
            {/* SVG Background Connections */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(68,94,243,0.4)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.05)" />
                </linearGradient>
              </defs>
              {connections.map((conn) => (
                <line 
                  key={conn.id}
                  x1="50%" 
                  y1="50%" 
                  x2={`calc(50% + ${conn.x}px)`} 
                  y2={`calc(50% + ${conn.y}px)`} 
                  stroke="url(#lineGrad)" 
                  strokeWidth="1"
                  strokeDasharray={conn.status === "Pending" ? "4 4" : "0"}
                />
              ))}
            </svg>

            {/* Central Node (AcmeCo) */}
            <div className="relative z-20">
              <div className="w-40 h-40 bg-black border border-brand-500/50 rounded-[48px] flex flex-col items-center justify-center shadow-[0_0_80px_rgba(68,94,243,0.2)]">
                <div className="w-14 h-14 bg-brand-600 rounded-2xl flex items-center justify-center mb-3 shadow-[0_0_30px_rgba(68,94,243,0.5)]">
                  <span className="text-white font-black text-2xl leading-none">A</span>
                </div>
                <div className="text-center">
                  <span className="block text-[10px] font-bold text-brand-400 uppercase tracking-[0.3em]">Master Node</span>
                  <span className="text-sm font-black text-white uppercase italic tracking-tighter">AcmeCo</span>
                </div>
              </div>
              
              {/* Pulsing Core */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-brand-500/5 rounded-full animate-pulse pointer-events-none" />
            </div>

            {/* Partner Nodes */}
            {connections.map((conn) => (
              <div 
                key={conn.id} 
                className="absolute transition-transform duration-700 hover:scale-110 group" 
                style={{ transform: `translate(${conn.x}px, ${conn.y}px)` }}
              >
                <Link href={`/connections/${conn.id}`} className="relative block">
                  <div className={cn(
                    "w-24 h-24 bg-slate-900 border rounded-3xl flex flex-col items-center justify-center transition-all duration-300 shadow-2xl",
                    conn.status === "Active" ? "border-white/10 group-hover:border-brand-500/50" : "border-white/5 opacity-50 grayscale"
                  )}>
                    <conn.icon className={cn("w-6 h-6 mb-2", conn.status === "Active" ? "text-white" : "text-white/20")} />
                    <span className="text-[10px] font-black text-white tracking-tighter uppercase">{conn.name}</span>
                  </div>
                  
                  {/* Status Indicator */}
                  <div className="absolute -top-1 -right-1">
                    <span className="relative flex h-3 w-3">
                      <span className={cn(
                        "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                        conn.status === "Active" ? "bg-green-400" : "bg-rose-400"
                      )}></span>
                      <span className={cn(
                        "relative inline-flex rounded-full h-3 w-3 border-2 border-slate-900",
                        conn.status === "Active" ? "bg-green-500" : "bg-rose-500"
                      )}></span>
                    </span>
                  </div>

                  {/* Activity Label */}
                  {conn.status === "Active" && (
                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 bg-brand-600/10 border border-brand-500/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[8px] font-black text-brand-400 uppercase tracking-widest">{conn.messages.toLocaleString()} Messages</span>
                    </div>
                  )}
                </Link>
              </div>
            ))}
            
            {/* View Meta */}
            <div className="absolute top-10 left-10 p-6 dovetail-card border-white/10 max-w-xs space-y-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-white/30 uppercase tracking-[0.3em]">Network Latency</span>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-black text-brand-400">142ms</span>
                    <Activity className="w-4 h-4 text-brand-600" />
                  </div>
                </div>
                <div className="h-px bg-white/5" />
                <div className="flex gap-4">
                    <div className="space-y-1">
                      <span className="text-[8px] font-bold text-white/20 uppercase">Uptime</span>
                      <span className="block text-xs font-bold text-green-500">99.99%</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[8px] font-bold text-white/20 uppercase">Security</span>
                      <span className="block text-xs font-bold text-blue-500">Tier 4</span>
                    </div>
                </div>
            </div>
          </div>
        ) : (
          <div className="bg-black/40 h-full animate-fade-in">
            <table className="w-full text-left">
              <thead className="bg-white/5 text-[10px] font-bold uppercase tracking-[0.4em] text-white/30 border-b border-white/5">
                <tr>
                  <th className="px-10 py-6">Node Identifier</th>
                  <th className="px-10 py-6">Status</th>
                  <th className="px-10 py-6">Contracts</th>
                  <th className="px-10 py-6">Throughput</th>
                  <th className="px-10 py-6 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm font-medium">
                {connections.map((conn) => (
                  <tr key={conn.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-10 py-8">
                      <div className="flex items-center gap-4">
                        <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-2xl shadow-black", conn.color)}>
                          {conn.name.charAt(0)}
                        </div>
                        <div>
                          <span className="block font-black text-white uppercase italic tracking-tighter text-lg">{conn.name}</span>
                          <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Protocol v1.0</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-black tracking-widest border",
                        conn.status === "Active" ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                      )}>{conn.status.toUpperCase()}</span>
                    </td>
                    <td className="px-10 py-8 text-white/40 font-bold tracking-widest uppercase text-xs">{conn.rules} Rules Active</td>
                    <td className="px-10 py-8">
                      <div className="space-y-2 max-w-[100px]">
                        <span className="text-sm font-black text-white">{conn.messages.toLocaleString()}</span>
                        <div className="w-full h-0.5 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-500 w-2/3" />
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8 text-right">
                      <Link 
                        href={`/connections/${conn.id}`}
                        className="text-brand-400 hover:text-white font-black text-xs uppercase tracking-widest flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        Terminal <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
