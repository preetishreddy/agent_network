"use client";

import { useState, useEffect } from "react";
import { 
  ShieldCheck, 
  Handshake, 
  CheckCircle2, 
  ChevronRight,
  Settings2,
  Play,
  Check,
  Loader2,
  Info,
  ArrowRight,
  Zap,
  Cpu,
  Terminal,
  Send
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useParams, useRouter } from "next/navigation";

type Stage = 1 | 2 | 3;

const mockChatHistory = [
  { role: "agent", text: "I've loaded your base Agent Card. For this connection with the partner node, do you want to apply any specific overrides or additional security boundaries?" },
  { role: "user", text: "Yes, I want to lower the auto-approval threshold to $5,000 for this specific partner." },
  { role: "agent", text: "Understood. I've staged an override: order_approval.threshold updated from $10k to $5k. Anything else?" },
];

export default function ConnectionSetupPage() {
  const { id } = useParams();
  const name = typeof id === 'string' ? id.charAt(0).toUpperCase() + id.slice(1) : 'Partner';
  const router = useRouter();

  const [stage, setStage] = useState<Stage>(1);
  const [certifying, setCertifying] = useState(false);
  const [certProgress, setCertProgress] = useState(0);
  const [chatMessage, setChatMessage] = useState("");

  const startCertification = () => {
    setCertifying(true);
    const interval = setInterval(() => {
      setCertProgress(p => {
        if (p >= 100) {
          clearInterval(interval);
          setCertifying(false);
          setStage(3);
          return 100;
        }
        return p + 5;
      });
    }, 100);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-16 animate-fade-in selection:bg-brand-500 selection:text-white">
      {/* Header Section */}
      <div className="space-y-6">
        <div className="inline-flex items-center gap-3 px-4 py-2 bg-brand-600/10 border border-brand-600/20 rounded-full text-brand-400 text-[10px] font-black uppercase tracking-[0.3em] backdrop-blur-xl">
            <Zap className="w-3.5 h-3.5" /> Bilateral Handshake Initiated
        </div>
        <h1 className="text-6xl lg:text-[100px] font-black text-white tracking-tighter leading-[0.85] text-balance">
          {name.toUpperCase()} <br/> <span className="text-white/20 italic">PROTOCOL SYNC.</span>
        </h1>
        <p className="text-xl text-white/30 max-w-2xl leading-relaxed font-medium">Configure bilateral guardrails and certify the technical terminal before activating the autonomous link.</p>
      </div>

      {/* Vertical Timeline / Stages */}
      <div className="space-y-10 relative">
        {/* Line linking stages */}
        <div className="absolute left-[39px] top-10 bottom-10 w-px bg-white/5 z-0" />

        {/* Stage 1: Guardrail Config */}
        <div className={cn(
          "dovetail-card p-0 transition-all duration-700 relative z-10 overflow-hidden",
          stage === 1 ? "border-brand-500/50 bg-white/[0.02] shadow-[0_30px_100px_rgba(68,94,243,0.1)]" : "opacity-30 grayscale blur-[1px] h-32"
        )}>
          <div className="p-10 flex items-start gap-10 border-b border-white/5 bg-white/[0.01]">
            <div className={cn(
              "w-20 h-20 rounded-[28px] flex items-center justify-center shrink-0 border-2 transition-all duration-500",
              stage > 1 ? "bg-green-500 border-green-500 text-white shadow-[0_0_30px_rgba(34,197,94,0.3)]" : "bg-black border-brand-500 text-brand-500 shadow-[0_0_30px_rgba(68,94,243,0.2)]"
            )}>
              {stage > 1 ? <Check className="w-8 h-8" /> : <Terminal className="w-8 h-8" />}
            </div>
            <div className="space-y-2 flex-1">
              <span className="text-[10px] font-bold text-brand-500 uppercase tracking-[0.4em]">[STAGE 01]</span>
              <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">Bilateral Guardrails</h2>
              <p className="text-lg text-white/40 font-medium leading-relaxed">Talk to the Protocol Assistant to set partner-specific rules or override your base Agent Card.</p>
            </div>
          </div>

          {stage === 1 && (
            <div className="flex flex-col h-[600px] animate-fade-in bg-black">
              <div className="flex-1 overflow-y-auto p-10 space-y-8 scrollbar-hide">
                {mockChatHistory.map((msg, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "flex w-full animate-fade-in",
                      msg.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn(
                      "px-8 py-5 rounded-[32px] text-lg font-medium leading-relaxed tracking-tight shadow-2xl",
                      msg.role === "user" 
                        ? "bg-brand-600 text-white rounded-tr-none ml-12" 
                        : "bg-white/[0.04] text-white/80 border border-white/10 rounded-tl-none mr-12"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-8 border-t border-white/5 bg-white/[0.01] flex gap-4">
                <input 
                  type="text" 
                  className="flex-1 px-8 py-5 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-brand-500/10 focus:outline-none text-white text-lg font-medium transition-all"
                  placeholder="Request an override or rule update..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                />
                <button 
                  onClick={() => setStage(2)}
                  className="px-10 bg-white text-black font-black uppercase tracking-tighter text-xl rounded-2xl hover:bg-gray-200 transition-all active:scale-95"
                >
                  Finalize Rules
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Stage 2: Certification */}
        <div className={cn(
          "dovetail-card p-10 transition-all duration-700 relative z-10",
          stage === 2 ? "border-brand-500/50 bg-white/[0.02] shadow-[0_30px_100px_rgba(68,94,243,0.1)]" : stage < 2 ? "opacity-10 scale-95" : "opacity-30 grayscale blur-[1px]"
        )}>
          <div className="flex items-start gap-10">
            <div className={cn(
              "w-20 h-20 rounded-[28px] flex items-center justify-center shrink-0 border-2 transition-all duration-500",
              stage > 2 ? "bg-green-500 border-green-500 text-white shadow-[0_0_30px_rgba(34,197,94,0.3)]" : 
              stage === 2 ? "bg-black border-brand-500 text-brand-500 shadow-[0_0_30px_rgba(68,94,243,0.2)]" : "bg-black border-white/5 text-white/10"
            )}>
              {stage > 2 ? <Check className="w-8 h-8" /> : <ShieldCheck className="w-8 h-8" />}
            </div>
            <div className="space-y-8 flex-1">
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-brand-500 uppercase tracking-[0.4em]">[STAGE 02]</span>
                <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">Protocol Certification</h2>
                <p className="text-lg text-white/40 font-medium leading-relaxed">Running simulations to ensure your agents respect the bilateral overrides before going live.</p>
              </div>

              {stage === 2 && (
                <div className="space-y-8 animate-fade-in max-w-2xl">
                  {certifying ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.4em] text-brand-500">
                        <span>Verifying Overrides...</span>
                        <span>{certProgress}%</span>
                      </div>
                      <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-brand-600 to-indigo-400 transition-all duration-300 shadow-[0_0_15px_rgba(68,94,243,0.5)]" 
                          style={{ width: `${certProgress}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          { name: "Mapping $5k threshold...", done: certProgress > 30 },
                          { name: "Testing boundary cases...", done: certProgress > 60 },
                          { name: "Finalizing contract JSON...", done: certProgress > 90 },
                        ].map((task) => (
                          <div key={task.name} className={cn(
                            "flex items-center gap-4 p-4 rounded-xl border transition-all duration-500",
                            task.done ? "bg-green-500/5 border-green-500/20" : "bg-white/[0.02] border-white/5"
                          )}>
                            {task.done ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Loader2 className="w-4 h-4 text-white/20 animate-spin" />}
                            <span className={cn("text-xs font-black uppercase tracking-widest", task.done ? "text-white" : "text-white/20")}>{task.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={startCertification}
                      className="w-full sm:w-auto px-12 py-5 bg-white text-black font-black text-xl rounded-2xl hover:bg-gray-200 transition-all flex items-center justify-center gap-3 shadow-[0_20px_50px_rgba(255,255,255,0.1)] active:scale-95"
                    >
                      <Play className="w-6 h-6 fill-black" /> Run Certification
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stage 3: Capability Contract */}
        <div className={cn(
          "dovetail-card p-10 transition-all duration-700 relative z-10",
          stage === 3 ? "border-green-500/50 bg-green-500/[0.02] shadow-[0_30px_100px_rgba(34,197,94,0.1)]" : "opacity-10 scale-95"
        )}>
          <div className="flex items-start gap-10">
            <div className={cn(
              "w-20 h-20 rounded-[28px] flex items-center justify-center shrink-0 border-2 transition-all duration-500",
              stage === 3 ? "bg-green-500 border-green-500 text-white shadow-[0_0_30px_rgba(34,197,94,0.3)]" : "bg-black border-white/5 text-white/10"
            )}>
              <Settings2 className="w-8 h-8" />
            </div>
            <div className="space-y-8 flex-1">
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-brand-500 uppercase tracking-[0.4em] text-green-500">[STAGE 03]</span>
                <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">Bilateral Contract Active</h2>
                <p className="text-lg text-white/40 font-medium leading-relaxed">The machine-enforceable rules that extend your base Agent Card for this partner.</p>
              </div>

              {stage === 3 && (
                <div className="space-y-8 animate-fade-in max-w-2xl">
                  <div className="rounded-[24px] bg-slate-900 border border-white/5 overflow-hidden">
                    <div className="p-6 border-b border-white/5 bg-white/[0.01] flex items-center justify-between">
                       <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30">Contract Card JSON</span>
                       <div className="flex gap-2">
                          <div className="w-2 h-2 rounded-full bg-red-500/50" />
                          <div className="w-2 h-2 rounded-full bg-amber-500/50" />
                          <div className="w-2 h-2 rounded-full bg-green-500/50" />
                       </div>
                    </div>
                    <div className="p-8 font-mono text-sm leading-relaxed overflow-x-auto scrollbar-hide">
                      <pre className="text-brand-400">
{`{
  "base_agent": "Sales_Terminal_X",
  "partner": "${name}_Node",
  "overrides": [
    {
      "capability": "order_approval",
      "field": "threshold",
      "global": 10000,
      "bilateral": 5000,
      "enforcement": "STRICT_PROXY"
    }
  ],
  "additional_rules": [
    "Log all price quotes to connection_audit_stream"
  ]
}`}
                      </pre>
                    </div>
                  </div>

                  <button 
                    onClick={() => router.push(`/connections/${id}`)}
                    className="w-full bg-white text-black py-6 rounded-2xl font-black text-2xl uppercase tracking-tighter flex items-center justify-center gap-4 hover:bg-gray-200 transition-all shadow-[0_30px_100px_rgba(255,255,255,0.1)] active:scale-95"
                  >
                    Activate Sync <ArrowRight className="w-8 h-8" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
