"use client";

import { useState } from "react";
import { 
  Copy, 
  RefreshCw, 
  Download, 
  ExternalLink,
  ShieldCheck,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AgentCardPage() {
  const [view, setView] = useState<"simple" | "developer">("simple");

  return (
    <div className="max-w-5xl mx-auto space-y-12 animate-fade-in selection:bg-brand-500 selection:text-white">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic">Agent Card</h1>
          <p className="text-white/40 font-medium text-sm tracking-widest uppercase">Protocol Identity Specification</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="dovetail-button-secondary text-xs flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5" /> Re-run Onboarding
          </button>
          <button className="dovetail-button-primary text-xs flex items-center gap-2">
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
        </div>
      </div>

      {/* Main Info Card */}
      <div className="dovetail-card p-12 bg-white/[0.02] border-white/5 relative overflow-hidden">
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-16">
          <div className="md:col-span-2 space-y-10">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 bg-brand-600 rounded-3xl flex items-center justify-center text-white font-black text-4xl shadow-[0_0_40px_rgba(68,94,243,0.3)]">A</div>
              <div className="space-y-1">
                <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">AcmeCo Sales Agent</h2>
                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-white/30">
                  <span>IoT Manufacturing</span>
                  <span className="w-1 h-1 bg-white/10 rounded-full" />
                  <span className="text-brand-400 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Verified Node</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-brand-500">[01] MISSION PURPOSE</span>
              <p className="text-2xl text-white font-medium leading-tight max-w-2xl italic tracking-tight">
                "Autonomous handler for complex product catalog queries, real-time inventory synchronization, and bilateral B2B industrial order quoting."
              </p>
            </div>
          </div>

          <div className="space-y-8 md:border-l md:border-white/5 md:pl-16 flex flex-col justify-center">
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em]">Protocol Endpoint</span>
              <div className="flex items-center gap-3 group cursor-pointer">
                <code className="text-[10px] font-mono bg-white/5 px-3 py-1.5 border border-white/5 rounded-lg text-white/60 truncate max-w-[200px]">
                  reasoningEngines/8242...
                </code>
                <ExternalLink className="w-3 h-3 text-white/20 group-hover:text-brand-400 transition-colors" />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em]">Schema Engine</span>
              <p className="text-sm font-black text-white uppercase tracking-widest">v1.0.4 - FLASH 2.0</p>
            </div>
          </div>
        </div>

        {/* Decorative Element */}
        <Zap className="absolute -bottom-10 -right-10 w-48 h-48 text-brand-600 opacity-5 rotate-12" />
      </div>

      {/* Capabilities Section */}
      <div className="space-y-8">
        <div className="flex items-center justify-between border-b border-white/5 pb-8">
          <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">Bilateral Capabilities</h2>
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
            <button 
              onClick={() => setView("simple")}
              className={cn(
                "px-6 py-2 text-[10px] font-bold uppercase tracking-[0.2em] rounded-lg transition-all",
                view === "simple" ? "bg-white text-black shadow-lg" : "text-white/30 hover:text-white"
              )}
            >
              Visual
            </button>
            <button 
              onClick={() => setView("developer")}
              className={cn(
                "px-6 py-2 text-[10px] font-bold uppercase tracking-[0.2em] rounded-lg transition-all",
                view === "developer" ? "bg-white text-black shadow-lg" : "text-white/30 hover:text-white"
              )}
            >
              Schema
            </button>
          </div>
        </div>

        {view === "simple" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 animate-fade-in">
            {[
              { 
                name: "product_catalog", 
                desc: "Full protocol access to product specifications, multi-tier availability, and dynamic pricing matrices.", 
                sensitivity: "low",
                fields: ["sku", "category", "price_matrix", "stock_telemetry"]
              },
              { 
                name: "order_quoting", 
                desc: "Binding quote generation layer utilizing real-time quantity logic and regional logistics constraints.", 
                sensitivity: "high",
                fields: ["qty_intent", "region_code", "tax_identifier"]
              },
            ].map((cap) => (
              <div key={cap.name} className="dovetail-card p-10 space-y-10 group hover:border-brand-500/30 hover:bg-white/[0.04]">
                <div className="flex items-center justify-between">
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-[0.3em] px-3 py-1 rounded-full border",
                    cap.sensitivity === "low" ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                  )}>
                    {cap.sensitivity} TIER SENSITIVITY
                  </span>
                </div>
                <div className="space-y-3">
                  <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter group-hover:text-brand-400 transition-colors">{cap.name}</h3>
                  <p className="text-lg text-white/40 leading-relaxed font-medium tracking-tight">{cap.desc}</p>
                </div>
                <div className="space-y-4 pt-6 border-t border-white/5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20">Input Envelopes</span>
                  <div className="flex flex-wrap gap-2.5">
                    {cap.fields.map(f => (
                      <code key={f} className="text-[10px] font-mono bg-black border border-white/10 text-brand-400 px-3 py-1.5 rounded-lg uppercase">{f}</code>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[32px] p-4 bg-gray-900 shadow-2xl relative animate-fade-in group overflow-hidden border border-white/5">
            <button className="absolute top-8 right-8 p-3 bg-gray-800 text-white/40 rounded-xl hover:text-white transition-colors border border-gray-700 active:scale-95 z-20">
              <Copy className="w-5 h-5" />
            </button>
            <div className="p-10 font-mono text-sm leading-relaxed overflow-x-auto selection:bg-brand-500 selection:text-white scrollbar-hide">
              <pre className="text-brand-300">
                {JSON.stringify({
                  schema_version: "1.0.4",
                  company: { name: "AcmeCo", industry: "IoT Manufacturing", tier: "enterprise" },
                  agent: { 
                    name: "AcmeCo Sales Agent", 
                    endpoint: "reasoningEngines/8242595020494864384",
                    runtime: "gemini-2.0-flash"
                  },
                  capabilities: [
                    { 
                      name: "product_catalog", 
                      description: "Share product specs, availability, and pricing",
                      data_sensitivity: "low" 
                    },
                    { 
                      name: "order_quoting", 
                      description: "Generate quotes based on quantity and pricing tiers",
                      data_sensitivity: "high" 
                    }
                  ]
                }, null, 2)}
              </pre>
            </div>
            <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-brand-600/5 to-transparent pointer-events-none" />
          </div>
        )}
      </div>
    </div>
  );
}
