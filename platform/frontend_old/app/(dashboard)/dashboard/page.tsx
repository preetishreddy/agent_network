"use client";

import { 
  Users, 
  MessageSquareWarning, 
  Activity, 
  ShieldAlert,
  Plus,
  ArrowUpRight,
  MoreVertical,
  Grid,
  List as ListIcon,
  Search,
  Filter,
  Zap,
  Globe,
  Cpu,
  ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

const stats = [
  { label: "Active Nodes", value: "3", icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
  { label: "Pending Alerts", value: "3", icon: MessageSquareWarning, color: "text-amber-500", bg: "bg-amber-500/10" },
  { label: "Bilateral msgs", value: "1,242", icon: Activity, color: "text-brand-500", bg: "bg-brand-500/10" },
  { label: "Blocked Vectors", value: "12", icon: ShieldAlert, color: "text-rose-500", bg: "bg-rose-500/10" },
];

const connections = [
  { id: "walmart", name: "Walmart", status: "Active", messages: 842, escalations: 1, lastActive: "2m ago", color: "bg-blue-600", icon: ShieldCheck },
  { id: "smallshop", name: "SmallShop", status: "Active", messages: 156, escalations: 2, lastActive: "15m ago", color: "bg-emerald-600", icon: Globe },
  { id: "freightco", name: "FreightCo", status: "Active", messages: 244, escalations: 0, lastActive: "1h ago", color: "bg-indigo-600", icon: Cpu },
];

export default function DashboardPage() {
  return (
    <div className="space-y-16 animate-fade-in">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full">
             <div className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-pulse" />
             <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Operational Status: Optimal</span>
          </div>
          <h1 className="text-6xl lg:text-8xl font-black text-white tracking-tighter leading-none">TERMINAL <br/> <span className="text-white/20 uppercase italic tracking-tighter">Overview</span></h1>
        </div>
        
        {/* Quick Action & Global Support Combined */}
        <div className="flex items-center gap-4">
            {/* Redesigned Support/Escalation Module */}
            <div className="dovetail-card p-4 flex items-center gap-6 bg-brand-600 shadow-[0_20px_50px_rgba(68,94,243,0.2)] border-none">
               <div className="space-y-1">
                  <span className="block text-[8px] font-black text-white/60 uppercase tracking-widest">Protocol Support</span>
                  <span className="block text-xs font-bold text-white leading-none">A2A Technical Terminal</span>
               </div>
               <div className="h-8 w-px bg-white/20" />
               <button className="bg-black/20 hover:bg-black/40 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg transition-all active:scale-95">
                  Contact 지원
               </button>
            </div>
            
            <Link 
              href="/connect" 
              className="dovetail-button-primary h-full flex items-center justify-center min-w-[200px]"
            >
              New A2A connection
            </Link>
        </div>
      </div>

      {/* Stats Grid - Dovetail High End Style */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {stats.map((stat) => (
          <div key={stat.label} className="dovetail-card p-8 space-y-6 group hover:bg-white/[0.05]">
            <div className="flex items-center justify-between">
              <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-all group-hover:scale-110 shadow-inner border border-white/5", stat.bg)}>
                <stat.icon className={cn("w-6 h-6", stat.color)} />
              </div>
              <div className="flex gap-1.5">
                 {[1,2,3].map(i => <div key={i} className="w-1 h-4 bg-white/5 rounded-full overflow-hidden"><div className="h-full bg-brand-500/50 animate-pulse" style={{ animationDelay: `${i*200}ms` }} /></div>)}
              </div>
            </div>
            <div>
              <span className="block text-5xl font-black text-white tracking-tighter">{stat.value}</span>
              <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mt-1 block">{stat.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Nodes Section */}
      <div className="space-y-8">
        <div className="flex items-center justify-between border-b border-white/5 pb-8">
          <div className="flex items-center gap-10">
             <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">Bilateral Nodes</h2>
             <div className="flex items-center gap-6">
                <span className="text-[10px] font-black text-brand-500 uppercase tracking-[0.3em] cursor-pointer relative after:absolute after:-bottom-8 after:left-0 after:w-full after:h-0.5 after:bg-brand-500">Live Traffic</span>
                <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] cursor-pointer hover:text-white transition-colors">Pending Handshake</span>
             </div>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                <button className="p-2 bg-white text-black shadow-lg rounded-lg">
                  <Grid className="w-4 h-4" />
                </button>
                <button className="p-2 text-white/30 hover:text-white transition-colors">
                  <ListIcon className="w-4 h-4" />
                </button>
              </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {connections.map((conn) => (
            <Link 
              key={conn.id} 
              href={`/connections/${conn.id}`}
              className="dovetail-card group hover:border-brand-500/50 hover:shadow-[0_30px_100px_rgba(68,94,243,0.1)] transition-all duration-700"
            >
              <div className="p-10 space-y-10">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-5">
                    <div className={cn("w-16 h-16 rounded-[28px] flex items-center justify-center text-white shadow-2xl border border-white/10 group-hover:scale-105 transition-transform duration-500", conn.color)}>
                      <conn.icon className="w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="font-black text-white uppercase italic tracking-tighter text-xl group-hover:text-brand-400 transition-colors">{conn.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="relative flex h-2 w-2">
                           <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                           <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <span className="text-[9px] text-white/30 font-bold uppercase tracking-widest">{conn.status} SYNC</span>
                      </div>
                    </div>
                  </div>
                  <button className="text-white/10 hover:text-white p-1 transition-colors">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-6">
                   <div className="flex justify-between items-end">
                      <div className="space-y-1">
                         <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Protocol Throughput</span>
                         <span className="block text-3xl font-black text-white tracking-tighter">{conn.messages.toLocaleString()} <span className="text-xs font-bold text-white/20 tracking-normal uppercase">Events</span></span>
                      </div>
                      <div className="flex items-center gap-1 pb-1.5">
                         {[1,2,3,4,5,6].map(i => <div key={i} className={cn("w-1 rounded-full transition-all duration-700", i < 5 ? "h-6 bg-brand-500 shadow-[0_0_10px_rgba(68,94,243,0.5)]" : "h-3 bg-white/5")} />)}
                      </div>
                   </div>
                   <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-brand-600 to-indigo-400 w-2/3 rounded-full" />
                   </div>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-white/5">
                  <div className="flex items-center gap-6">
                     <div className="space-y-0.5">
                        <span className="block text-[8px] font-black text-white/20 uppercase">Latency</span>
                        <span className="block text-[10px] font-black text-brand-400 uppercase tracking-widest">142MS</span>
                     </div>
                     <div className="space-y-0.5">
                        <span className="block text-[8px] font-black text-white/20 uppercase">Error</span>
                        <span className="block text-[10px] font-black text-rose-500 uppercase tracking-widest">0.02%</span>
                     </div>
                  </div>
                  <div className="flex items-center gap-2 text-white/20 group-hover:text-white transition-all uppercase tracking-[0.3em] text-[10px] font-black group-hover:translate-x-1">
                    Terminal <ArrowUpRight className="w-4 h-4 text-brand-500" />
                  </div>
                </div>
              </div>
            </Link>
          ))}

          <Link 
            href="/connect"
            className="dovetail-card border-dashed border-white/10 bg-white/[0.01] flex flex-col items-center justify-center p-10 space-y-6 hover:bg-white/[0.03] hover:border-brand-500/50 hover:shadow-2xl transition-all group active:scale-95"
          >
            <div className="w-20 h-20 rounded-[32px] bg-black border border-white/10 flex items-center justify-center group-hover:bg-brand-600 group-hover:border-brand-600 shadow-2xl transition-all duration-500 group-hover:scale-105">
              <Plus className="w-8 h-8 text-white/20 group-hover:text-white transition-colors" />
            </div>
            <div className="text-center space-y-1">
              <span className="block font-black text-white/40 group-hover:text-white uppercase tracking-[0.3em] text-xs transition-colors">Establish Node</span>
              <span className="block text-[9px] font-bold text-white/10 uppercase tracking-widest">Autonomous Bilateral Protocol</span>
            </div>
          </Link>
        </div>
      </div>

      {/* Decorative Glow */}
      <Zap className="fixed bottom-20 right-20 w-64 h-64 text-brand-500/5 -rotate-12 pointer-events-none" />
    </div>
  );
}
