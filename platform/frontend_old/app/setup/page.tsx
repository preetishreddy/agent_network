"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Globe, 
  MessageSquare, 
  CheckCircle2, 
  ChevronRight,
  ArrowRight,
  Send,
  Copy,
  Plus,
  ShieldCheck,
  Zap,
  Terminal,
  Cpu,
  Users
} from "lucide-react";
import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4;

const categories = [
  "E-commerce", "Logistics", "Procurement", "Manufacturing", "Retail", "Other"
];

const mockChatHistory = [
  { role: "agent", text: "Hi! I'm your Onboarding Assistant. Let's get your agent registered. First, what does your agent do?" },
  { role: "user", text: "It's a sales agent for AcmeCo." },
  { role: "agent", text: "Got it. What are its main capabilities?" },
];

export default function SetupPage() {
  const [step, setStep] = useState<Step>(1);
  const router = useRouter();
  
  // Step 1 State
  const [endpoint, setEndpoint] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Manufacturing");

  // Step 2 State
  const [chatMessage, setChatMessage] = useState("");
  
  // Step 3 State
  const [view, setView] = useState<"simple" | "developer">("simple");

  const nextStep = () => setStep((s) => (s + 1) as Step);

  const ProgressHeader = () => (
    <div className="bg-black border-b border-white/5 px-8 py-6 sticky top-0 z-50 backdrop-blur-3xl bg-black/50">
      <div className="max-w-[1600px] mx-auto flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center shadow-[0_0_30px_rgba(68,94,243,0.3)]">
            <span className="text-white font-black text-2xl leading-none">A</span>
          </div>
          <div className="space-y-0.5">
             <span className="block font-black text-xl tracking-tighter uppercase italic text-white leading-none">Agent Registration</span>
             <span className="block text-[8px] font-bold text-white/20 uppercase tracking-[0.4em]">Protocol Node 04-X</span>
          </div>
        </div>
        
        <div className="flex items-center gap-10">
          <div className="hidden md:flex items-center gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <div className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-black border transition-all duration-500",
                  i === step ? "border-brand-500 bg-brand-600 text-white shadow-[0_0_20px_rgba(68,94,243,0.4)] scale-110" : 
                  i < step ? "border-green-500/30 bg-green-500/10 text-green-500" : "border-white/5 bg-white/[0.02] text-white/20"
                )}>
                  {i < step ? <CheckCircle2 className="w-4 h-4" /> : i}
                </div>
                {i < 4 && <div className={cn("w-10 h-px", i < step ? "bg-brand-600" : "bg-white/5")} />}
              </div>
            ))}
          </div>
          <button 
              onClick={() => router.push("/")}
              className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 hover:text-rose-500 transition-colors"
          >
              Abort Protocol
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-black selection:bg-brand-500 selection:text-white dovetail-grid">
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className={cn(
          "flex-1 flex flex-col mx-auto w-full transition-all duration-700",
          step === 2 ? "max-w-none p-0" : "max-w-5xl"
        )}>
          
          {/* Step 1: Agent Endpoint */}
          {step === 1 && (
            <>
              <ProgressHeader />
              <div className="px-8 py-24">
                <div className="max-w-3xl space-y-16 animate-fade-in">
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-3 px-4 py-2 bg-brand-600/10 border border-brand-600/20 rounded-full text-brand-400 text-[10px] font-black uppercase tracking-[0.3em]">
                       <Globe className="w-3.5 h-3.5" /> Outbound Node Identifier
                    </div>
                    <h1 className="text-7xl lg:text-9xl font-black text-white tracking-tighter leading-[0.85] text-balance">
                      WHERE IS YOUR <br/> <span className="text-white/20 italic text-[0.8em]">AGENT ENGINE?</span>
                    </h1>
                    <p className="text-xl lg:text-2xl text-white/30 font-medium leading-relaxed max-w-2xl">Establish the technical terminal or cloud resource name where the protocol should route bilateral requests.</p>
                  </div>

                  <div className="space-y-12">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2">Protocol Endpoint URL</label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none transition-colors group-focus-within:text-brand-400">
                          <Zap className="h-6 w-6" />
                        </div>
                        <input 
                          type="text" 
                          className="block w-full pl-16 pr-6 py-6 bg-white/[0.03] border border-white/10 rounded-[28px] focus:ring-4 focus:ring-brand-500/10 focus:outline-none text-2xl font-black text-white transition-all placeholder:text-white/5"
                          placeholder="e.g. reasoningEngines/8242..."
                          value={endpoint}
                          onChange={(e) => setEndpoint(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-6">
                      <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2">Sector Classification</label>
                      <div className="flex flex-wrap gap-4">
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={cn(
                              "px-8 py-4 text-xs font-black uppercase tracking-[0.2em] border-2 rounded-2xl transition-all active:scale-95",
                              selectedCategory === cat 
                                ? "bg-white border-white text-black shadow-[0_20px_50px_rgba(255,255,255,0.2)]" 
                                : "bg-white/[0.02] border-white/5 text-white/30 hover:border-white/20 hover:text-white"
                            )}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button 
                      onClick={nextStep}
                      className="w-full sm:w-auto px-16 py-6 bg-brand-600 text-white font-black text-2xl uppercase tracking-tighter rounded-2xl hover:bg-brand-500 transition-all flex items-center justify-center gap-4 shadow-[0_30px_60px_rgba(68,94,243,0.3)] active:scale-95"
                    >
                      Initiate Handshake <ArrowRight className="w-8 h-8" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Step 2: Onboarding Conversation */}
          {step === 2 && (
            <div className="flex-1 flex flex-col bg-black animate-fade-in">
              <div className="px-12 py-8 border-b border-white/5 bg-white/[0.01] flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <div className="w-16 h-16 bg-brand-600 rounded-2xl flex items-center justify-center text-white font-black text-3xl shadow-2xl">A</div>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-4 border-black animate-pulse shadow-[0_0_20px_rgba(34,197,94,0.6)]" />
                  </div>
                  <div>
                    <span className="block text-2xl font-black text-white uppercase italic tracking-tighter leading-none">Protocol Assistant</span>
                    <span className="block text-[10px] font-bold text-white/20 uppercase tracking-[0.5em] mt-1.5">Validation Layer Active • Session SEC-094</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden lg:flex items-center gap-8 mr-8">
                     <div className="text-right">
                        <span className="block text-[8px] font-black text-white/20 uppercase tracking-widest">Network Latency</span>
                        <span className="block text-xs font-mono text-brand-400">12ms</span>
                     </div>
                     <div className="text-right">
                        <span className="block text-[8px] font-black text-white/20 uppercase tracking-widest">Encrypted Stream</span>
                        <span className="block text-xs font-mono text-green-500">AES-256</span>
                     </div>
                  </div>
                  <div className="px-6 py-2.5 bg-brand-500/10 border border-brand-500/20 rounded-full text-[10px] font-black uppercase tracking-[0.3em] text-brand-400 shadow-inner">
                    Live Telemetry
                  </div>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-12 lg:p-24 space-y-12 scrollbar-hide">
                <div className="max-w-6xl mx-auto space-y-12">
                  {mockChatHistory.map((msg, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "flex w-full animate-fade-in",
                        msg.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      <div className={cn(
                        "flex max-w-[80%]",
                        msg.role === "user" ? "flex-row-reverse" : "items-start gap-6"
                      )}>
                        {msg.role === "agent" && (
                          <div className="w-12 h-12 bg-white/5 rounded-2xl shrink-0 flex items-center justify-center text-white/30 border border-white/10 mt-1">
                            <Terminal className="w-6 h-6" />
                          </div>
                        )}
                        <div className={cn(
                          "px-10 py-7 rounded-[40px] text-xl font-medium leading-relaxed tracking-tight shadow-2xl transition-all",
                          msg.role === "user" 
                            ? "bg-brand-600 text-white shadow-brand-500/20 rounded-tr-none ml-12" 
                            : "bg-white/[0.03] text-white/90 border border-white/10 rounded-tl-none mr-12"
                        )}>
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Protocol Chips */}
                  <div className="flex flex-wrap gap-4 pt-8 justify-center">
                    {["order_approval", "inventory_sync", "shipment_terminal", "pricing_engine", "vendor_verify"].map(c => (
                      <button key={c} className="px-8 py-3 bg-white/[0.02] border border-white/5 text-white/40 text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-brand-500 hover:text-white hover:border-brand-500 transition-all shadow-xl active:scale-95">
                        + {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-12 border-t border-white/5 bg-black/50 backdrop-blur-3xl">
                <div className="max-w-5xl mx-auto relative group">
                  <input 
                    type="text" 
                    className="w-full pl-10 pr-32 py-8 bg-white/[0.03] border border-white/10 rounded-[32px] focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500/50 focus:outline-none text-2xl font-black text-white transition-all placeholder:text-white/5"
                    placeholder="Type protocol response..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                  />
                  <button 
                    onClick={nextStep}
                    className="absolute right-6 top-1/2 -translate-y-1/2 w-20 h-20 bg-white text-black rounded-3xl hover:bg-brand-500 hover:text-white transition-all shadow-2xl flex items-center justify-center active:scale-90"
                  >
                    <Send className="w-8 h-8" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Review Agent Card */}
          {step === 3 && (
            <>
              <ProgressHeader />
              <div className="px-8 py-24">
                <div className="space-y-16 animate-fade-in">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-10">
                    <div className="space-y-6">
                      <div className="inline-flex items-center gap-3 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-full text-green-500 text-[10px] font-black uppercase tracking-[0.3em]">
                        <ShieldCheck className="w-3.5 h-3.5" /> Protocol Logic Mapped
                      </div>
                      <h1 className="text-7xl lg:text-9xl font-black text-white tracking-tighter leading-[0.85]">VERIFY <br/> <span className="text-white/20 italic text-[0.8em]">SCHEMA.</span></h1>
                      <p className="text-xl lg:text-2xl text-white/30 font-medium max-w-2xl leading-relaxed">The AI has generated your bilateral capabilities. Verify the technical terminal logic before confirmation.</p>
                    </div>
                    <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 backdrop-blur-xl">
                      <button 
                        onClick={() => setView("simple")}
                        className={cn(
                          "px-8 py-3 text-[10px] font-black uppercase tracking-[0.3em] rounded-xl transition-all",
                          view === "simple" ? "bg-white text-black shadow-2xl shadow-white/10" : "text-white/20 hover:text-white"
                        )}
                      >
                        Visual
                      </button>
                      <button 
                        onClick={() => setView("developer")}
                        className={cn(
                          "px-8 py-3 text-[10px] font-black uppercase tracking-[0.3em] rounded-xl transition-all",
                          view === "developer" ? "bg-white text-black shadow-2xl shadow-white/10" : "text-white/20 hover:text-white"
                        )}
                      >
                        Terminal
                      </button>
                    </div>
                  </div>

                  {view === "simple" ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      {[
                        { name: "product_catalog", desc: "Multi-tier protocol access to specs and pricing.", sensitivity: "low", threshold: "None", exclusions: "None" },
                        { name: "order_quoting", desc: "Bilateral quote generation with logistics logic.", sensitivity: "high", threshold: "$10,000", exclusions: "Over $50k" },
                      ].map((cap) => (
                        <div key={cap.name} className="dovetail-card p-12 space-y-10 relative overflow-hidden group hover:border-brand-500/40 hover:bg-white/[0.04]">
                          <div className="flex items-center justify-between relative z-10">
                            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-brand-400 px-4 py-1.5 bg-brand-500/10 rounded-full border border-brand-500/20">Protocol Node</span>
                            <span className={cn(
                              "text-[10px] font-black uppercase tracking-[0.3em] px-4 py-1.5 rounded-full border",
                              cap.sensitivity === "low" ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                            )}>
                              {cap.sensitivity} TIER
                            </span>
                          </div>
                          <div className="space-y-4 relative z-10">
                            <h3 className="text-4xl font-black text-white uppercase italic tracking-tighter group-hover:text-brand-400 transition-colors leading-none">{cap.name}</h3>
                            <p className="text-xl text-white/30 font-medium leading-relaxed tracking-tight">{cap.desc}</p>
                          </div>
                          <div className="pt-10 border-t border-white/5 grid grid-cols-2 gap-10 relative z-10">
                            <div className="space-y-1.5">
                              <span className="block text-[10px] font-black text-white/10 uppercase tracking-[0.4em]">Autonomy</span>
                              <span className="block text-lg font-black text-white uppercase">{cap.threshold}</span>
                            </div>
                            <div className="space-y-1.5">
                              <span className="block text-[10px] font-black text-white/10 uppercase tracking-[0.4em]">Exclusions</span>
                              <span className="block text-lg font-black text-white uppercase">{cap.exclusions}</span>
                            </div>
                          </div>
                          <Zap className="absolute -bottom-10 -right-10 w-32 h-32 text-brand-500/5 group-hover:text-brand-500/10 transition-colors rotate-12" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-[48px] p-6 bg-gray-950 shadow-2xl relative group overflow-hidden border border-white/5">
                      <button className="absolute top-10 right-10 p-4 bg-gray-900 text-white/30 rounded-2xl hover:text-white transition-colors border border-white/5 active:scale-90 z-20 shadow-2xl">
                        <Copy className="w-6 h-6" />
                      </button>
                      <div className="p-12 font-mono text-base leading-relaxed overflow-x-auto scrollbar-hide">
                        <pre className="text-brand-400">
                          {JSON.stringify({
                            schema_version: "1.0.4",
                            company: { name: "AcmeCo", industry: "IoT Manufacturing", protocol: "A2A" },
                            agent: { name: "Sales_Terminal_X", endpoint: endpoint || "protocol://node-8242" },
                            capabilities: [
                              { name: "product_catalog", sensitivity: "low" },
                              { name: "order_quoting", sensitivity: "high" }
                            ]
                          }, null, 2)}
                        </pre>
                      </div>
                      <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(68,94,243,0.05)_0%,transparent_50%)] pointer-events-none" />
                    </div>
                  )}

                  <div className="pt-16 border-t border-white/5 flex items-center justify-between">
                    <button className="text-[10px] font-black text-white/20 hover:text-white uppercase tracking-[0.4em] transition-all flex items-center gap-4 group">
                      <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-700" /> Request adjustments
                    </button>
                    <button 
                      onClick={nextStep}
                      className="px-20 py-6 bg-white text-black font-black text-2xl uppercase tracking-tighter rounded-2xl hover:bg-gray-200 transition-all shadow-[0_30px_60px_rgba(255,255,255,0.15)] active:scale-95"
                    >
                      Finalize Node <ArrowRight className="w-8 h-8" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Step 4: Done */}
          {step === 4 && (
            <>
              <ProgressHeader />
              <div className="px-8 py-24">
                <div className="max-w-4xl mx-auto text-center space-y-20 animate-fade-in">
                  <div className="space-y-8">
                    <div className="flex justify-center">
                      <div className="w-32 h-32 bg-green-500/5 rounded-[40px] border-2 border-green-500/20 flex items-center justify-center text-green-500 shadow-[0_0_50px_rgba(34,197,94,0.15)] animate-bounce duration-[2500ms]">
                        <CheckCircle2 className="w-16 h-16" />
                      </div>
                    </div>
                    <h1 className="text-8xl lg:text-[120px] font-black text-white tracking-[1px] leading-[0.8] text-balance">
                      PROTOCOL <br/> <span className="text-brand-500 italic">ACTIVATED.</span>
                    </h1>
                    <p className="text-2xl text-white/30 font-medium max-w-xl mx-auto leading-relaxed">Your organization node is now live and synchronized with the AgentNetwork backbone.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-left">
                    <button 
                      onClick={() => router.push("/connect")}
                      className="dovetail-card p-12 space-y-8 hover:border-brand-500 hover:bg-white/[0.02] hover:shadow-[0_40px_100px_rgba(68,94,243,0.1)] transition-all group active:scale-[0.98]"
                    >
                      <div className="w-16 h-16 bg-brand-600 rounded-2xl flex items-center justify-center text-white group-hover:scale-110 transition-all shadow-xl">
                        <Users className="w-8 h-8" />
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">Handshake Node</h3>
                        <p className="text-white/30 font-medium text-lg leading-relaxed">Establish bilateral links with partners to start secure autonomous transacting.</p>
                      </div>
                      <ChevronRight className="w-8 h-8 text-white/10 group-hover:text-brand-500 transition-all group-hover:translate-x-2" />
                    </button>

                    <button 
                      className="dovetail-card p-12 space-y-8 hover:border-white/30 hover:bg-white/[0.02] hover:shadow-[0_40px_100px_rgba(255,255,255,0.05)] transition-all group active:scale-[0.98]"
                    >
                      <div className="w-16 h-16 bg-white/[0.05] border border-white/10 rounded-2xl flex items-center justify-center text-white/20 group-hover:text-white transition-all shadow-sm">
                        <Copy className="w-8 h-8" />
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">Share Auth Code</h3>
                        <p className="text-white/30 font-medium text-lg leading-relaxed italic">ACME-7721-BETA (Master Authorization Code)</p>
                      </div>
                      <ChevronRight className="w-8 h-8 text-white/10 group-hover:text-white transition-all group-hover:translate-x-2" />
                    </button>
                  </div>

                  <button 
                    onClick={() => router.push("/dashboard")}
                    className="text-[10px] font-black text-brand-400 hover:text-white tracking-[0.5em] uppercase border-b-2 border-brand-500/20 hover:border-brand-500 transition-all pb-2"
                  >
                    Enter Management Terminal
                  </button>
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

// Simple RefreshCw icon if not already imported
function RefreshCw(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  )
}
