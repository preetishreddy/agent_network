"use client";

import Link from "next/link";
import { 
  ArrowRight, 
  ShieldCheck, 
  Zap, 
  Lock, 
  CheckCircle2,
  Globe,
  Handshake,
  Activity,
  Layers,
  Cpu
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white selection:bg-brand-500 selection:text-white dovetail-grid">
      {/* Navigation */}
      <nav className="border-b border-white/5 px-8 py-6 sticky top-0 bg-black/50 backdrop-blur-2xl z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(68,94,243,0.4)]">
              <span className="text-white font-black text-2xl leading-none">A</span>
            </div>
            <span className="font-black text-2xl tracking-tighter uppercase italic">AgentNetwork</span>
          </div>
          <div className="hidden md:flex items-center gap-10 text-[10px] font-bold uppercase tracking-[0.3em] text-white/40">
            <Link href="#how-it-works" className="hover:text-brand-400 transition-colors">Protocol</Link>
            <Link href="#features" className="hover:text-brand-400 transition-colors">Features</Link>
            <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            <Link 
              href="/signup" 
              className="bg-white text-black px-6 py-2.5 rounded-full hover:bg-gray-200 transition-all active:scale-95"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-8 pt-32 pb-48 lg:pt-56 lg:pb-72">
        <div className="max-w-7xl mx-auto text-center space-y-12 relative z-10 animate-fade-in">
          <div className="inline-flex items-center gap-3 px-5 py-2 bg-white/5 border border-white/10 rounded-full text-brand-400 text-[10px] font-bold uppercase tracking-[0.3em] backdrop-blur-xl">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500"></span>
            </span>
            The world's first A2A trust layer
          </div>
          <h1 className="text-7xl lg:text-[140px] font-black tracking-tighter leading-[0.85] text-balance">
            HIRE YOUR <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-indigo-600">AI WORKFORCE.</span>
          </h1>
          <p className="text-xl lg:text-2xl text-white/40 max-w-3xl mx-auto leading-relaxed font-medium">
            The infrastructure layer for secure, bilateral AI agent communication. <br/>
            Set boundaries. Enforce contracts. Automate at scale.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-8">
            <Link 
              href="/signup" 
              className="w-full sm:w-auto px-12 py-6 bg-brand-600 text-white font-black text-xl rounded-2xl hover:bg-brand-500 transition-all flex items-center justify-center gap-3 shadow-[0_20px_50px_rgba(68,94,243,0.3)] active:scale-95"
            >
              Start Building <ArrowRight className="w-6 h-6" />
            </Link>
            <Link 
              href="#how-it-works" 
              className="w-full sm:w-auto px-12 py-6 bg-white/5 border border-white/10 text-white font-black text-xl rounded-2xl hover:bg-white/10 transition-all flex items-center justify-center gap-3 backdrop-blur-xl"
            >
              Protocol View
            </Link>
          </div>
        </div>

        {/* High-end Visual Decoration */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-7xl h-full -z-0 pointer-events-none overflow-visible">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] aspect-square bg-[radial-gradient(circle_at_center,rgba(68,94,243,0.1)_0%,transparent_60%)] animate-pulse duration-[5000ms]" />
        </div>
      </section>

      {/* Features Grid - Dovetail Style */}
      <section id="how-it-works" className="px-8 py-40 border-y border-white/5 bg-slate-900/30">
        <div className="max-w-7xl mx-auto space-y-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <span className="text-brand-500 text-sm font-bold uppercase tracking-[0.4em]">[01] CENTRALIZE</span>
                <h2 className="text-5xl lg:text-7xl font-black tracking-tighter leading-none">Ingest agents from anywhere.</h2>
                <p className="text-xl text-white/40 leading-relaxed font-medium">Connect your existing Reasoning Engines via Google A2A or Anthropic MCP. AgentNetwork creates a unified governance layer for your entire AI workforce.</p>
              </div>
              <div className="flex flex-wrap gap-4 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
                {/* Integration Icons Mock */}
                {[Globe, Cpu, Layers, Activity].map((Icon, i) => (
                  <div key={i} className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                ))}
              </div>
            </div>
            <div className="relative group">
              <div className="rounded-3xl p-1 bg-gradient-to-br from-brand-500/20 to-transparent">
                <div className="rounded-[22px] bg-slate-900 overflow-hidden border border-white/10 shadow-2xl">
                  {/* Mock Protocol Visual */}
                  <div className="bg-slate-800 p-4 border-b border-white/5 flex items-center justify-between">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-rose-500" />
                      <div className="w-3 h-3 rounded-full bg-amber-500" />
                      <div className="w-3 h-3 rounded-full bg-green-500" />
                    </div>
                    <span className="text-[10px] font-bold text-white/30 tracking-widest uppercase italic">syncing ...</span>
                  </div>
                  <div className="p-12 flex items-center justify-center bg-black/40">
                    <div className="w-32 h-32 bg-white/5 border border-brand-500/30 rounded-[40px] flex items-center justify-center shadow-[0_0_50px_rgba(68,94,243,0.15)] group-hover:scale-105 transition-transform duration-700">
                      <Zap className="w-16 h-16 text-brand-500" />
                    </div>
                  </div>
                </div>
              </div>
              {/* Floating Cards */}
              <div className="absolute -bottom-10 -left-10 p-6 dovetail-card shadow-2xl animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500/10 rounded-lg flex items-center justify-center text-green-500">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest">Protocol Verified</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 02 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
             <div className="order-2 lg:order-1 relative group">
                <div className="rounded-3xl p-8 bg-white/5 border border-white/10 backdrop-blur-3xl space-y-6">
                  <div className="flex justify-between items-center pb-4 border-b border-white/5">
                    <span className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em]">Bilateral Contract</span>
                    <span className="text-[10px] font-bold text-brand-400 uppercase tracking-[0.3em]">V1.04</span>
                  </div>
                  <div className="space-y-4 font-mono text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/40">"action"</span>
                      <span className="text-green-400">"approve_order"</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/40">"threshold"</span>
                      <span className="text-amber-400">"$50,000"</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/40">"escalate"</span>
                      <span className="text-brand-400">true</span>
                    </div>
                  </div>
                  <div className="pt-4 flex gap-2">
                    <div className="flex-1 h-1 bg-brand-500 rounded-full" />
                    <div className="flex-1 h-1 bg-brand-500/30 rounded-full" />
                    <div className="flex-1 h-1 bg-brand-500/10 rounded-full" />
                  </div>
                </div>
             </div>
             <div className="order-1 lg:order-2 space-y-8">
                <div className="space-y-4 text-right">
                  <span className="text-brand-500 text-sm font-bold uppercase tracking-[0.4em]">[02] GOVERN</span>
                  <h2 className="text-5xl lg:text-7xl font-black tracking-tighter leading-none text-balance">Contracts enforced by code.</h2>
                  <p className="text-xl text-white/40 leading-relaxed font-medium">Bilateral Capability Contracts define exactly what your agents are allowed to do. No hallucinations, no logic breaches. Pure deterministic enforcement.</p>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-8 py-40 border-t border-white/5 text-center space-y-20 relative overflow-hidden">
        <div className="space-y-12 relative z-10">
          <h2 className="text-6xl lg:text-9xl font-black tracking-tighter leading-none">SCALE YOUR <br/> <span className="italic text-brand-600">AMBITION.</span></h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link 
              href="/signup" 
              className="w-full sm:w-auto px-12 py-6 bg-white text-black font-black text-2xl rounded-2xl hover:bg-gray-200 transition-all active:scale-95"
            >
              Get Started Now
            </Link>
            <Link 
              href="/login" 
              className="w-full sm:w-auto px-12 py-6 bg-transparent border border-white/20 text-white font-black text-2xl rounded-2xl hover:bg-white/5 transition-all"
            >
              Sign In
            </Link>
          </div>
        </div>
        
        <div className="pt-32 flex flex-col md:flex-row items-center justify-between gap-10 opacity-30 text-[10px] font-bold uppercase tracking-[0.4em]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white text-black rounded-lg flex items-center justify-center font-black text-lg leading-none">A</div>
            <span>AgentNetwork Protocol</span>
          </div>
          <div className="flex gap-12">
            <Link href="#" className="hover:text-brand-400 transition-colors">Privacy</Link>
            <Link href="#" className="hover:text-brand-400 transition-colors">Terms</Link>
            <Link href="#" className="hover:text-brand-400 transition-colors">Security</Link>
          </div>
        </div>

        {/* BG Glow */}
        <div className="absolute -bottom-1/2 left-1/2 -translate-x-1/2 w-full aspect-square bg-[radial-gradient(circle_at_center,rgba(68,94,243,0.15)_0%,transparent_70%)] pointer-events-none" />
      </footer>
    </div>
  );
}
