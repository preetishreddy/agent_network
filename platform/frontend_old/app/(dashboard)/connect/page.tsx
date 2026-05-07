"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Send, 
  Key, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  Mail,
  Building2,
  Copy,
  Plus,
  Zap,
  Globe,
  Terminal
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function ConnectPage() {
  const [inviteSent, setInviteSent] = useState(false);
  const router = useRouter();

  return (
    <div className="max-w-6xl mx-auto space-y-16 animate-fade-in selection:bg-brand-500 selection:text-white">
      {/* Header Section */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-3 px-4 py-2 bg-brand-600/10 border border-brand-600/20 rounded-full text-brand-400 text-[10px] font-black uppercase tracking-[0.3em] backdrop-blur-xl">
            <Plus className="w-3.5 h-3.5" /> Node Expansion Initiated
        </div>
        <h1 className="text-6xl lg:text-[100px] font-black text-white tracking-tighter leading-[0.85] text-balance">
          ESTABLISH <br/> <span className="text-white/20 italic">NEW LINK.</span>
        </h1>
        <p className="text-xl text-white/30 max-w-2xl leading-relaxed font-medium">Generate invite protocols or validate bilateral codes to expand your autonomous agent network.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Send an Invite */}
        <div className="dovetail-card p-10 space-y-10 group hover:border-brand-500/50 hover:bg-white/[0.04]">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-brand-600 rounded-[28px] flex items-center justify-center text-white shadow-[0_0_30px_rgba(68,94,243,0.3)]">
              <Mail className="w-7 h-7" />
            </div>
            <div className="space-y-1">
               <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">Generate Invite</h2>
               <p className="text-sm font-bold text-white/20 uppercase tracking-widest">Protocol Outbound</p>
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-1">Partner Node Identifier</label>
              <div className="flex gap-4">
                <input 
                  type="text" 
                  className="flex-1 px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-brand-500/10 focus:outline-none text-white font-black tracking-tight transition-all placeholder:text-white/10"
                  placeholder="e.g. procurement@walmart.com"
                />
                <button 
                  onClick={() => setInviteSent(true)}
                  className="dovetail-button-primary px-10 h-[60px]"
                >
                  Generate
                </button>
              </div>
            </div>
            
            {inviteSent && (
              <div className="p-6 bg-green-500/5 border border-green-500/20 rounded-2xl flex items-start gap-6 animate-fade-in">
                <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0 mt-1" />
                <div className="space-y-4 flex-1">
                  <p className="text-sm text-green-500/80 font-black uppercase tracking-widest leading-relaxed">Protocol generated. Link established. Share the bilateral code manually if required.</p>
                  <div className="flex items-center justify-between bg-black border border-green-500/20 p-4 rounded-xl text-lg font-mono font-black text-white shadow-2xl">
                    ACME-WMT-BETA
                    <button className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-white/40 hover:text-white transition-all active:scale-90">
                      <Copy className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Enter Invite Code */}
        <div className="dovetail-card p-10 space-y-10 group hover:border-brand-500/50 hover:bg-white/[0.04]">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-white/[0.05] border border-white/10 rounded-[28px] flex items-center justify-center text-white/40 group-hover:text-white transition-colors duration-500">
              <Key className="w-7 h-7" />
            </div>
            <div className="space-y-1">
               <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">Validate Code</h2>
               <p className="text-sm font-bold text-white/20 uppercase tracking-widest">Protocol Inbound</p>
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-1">Handshake Authorization Code</label>
              <div className="flex gap-4">
                <input 
                  type="text" 
                  className="flex-1 px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-brand-500/10 focus:outline-none text-white font-mono font-black tracking-widest transition-all placeholder:text-white/10"
                  placeholder="PASTE PROTOCOL CODE..."
                />
                <button className="dovetail-button-secondary px-10 h-[60px]">Validate</button>
              </div>
            </div>
            <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest leading-relaxed">Incoming handshake authorization automatically maps partner metadata and initiates the bilateral negotiation terminal.</p>
          </div>
        </div>

      </div>

      {/* Pending Queue */}
      <div className="space-y-8">
        <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter flex items-center gap-4">
            <Terminal className="w-6 h-6 text-brand-500" />
            Handshake Queue
        </h3>
        <div className="dovetail-card overflow-hidden bg-white/[0.01]">
          <table className="w-full text-left border-collapse">
            <thead className="bg-white/5 text-[10px] font-black uppercase tracking-[0.4em] text-white/30 border-b border-white/5">
              <tr>
                <th className="px-10 py-6">Protocol Identifier</th>
                <th className="px-10 py-6">Type</th>
                <th className="px-10 py-6">Timestamp</th>
                <th className="px-10 py-6">Status</th>
                <th className="px-10 py-6 text-right">Terminal Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {[
                { name: "Target Corp", type: "OUTBOUND", date: "05.05.26", status: "PENDING" },
                { name: "HomeDepot", type: "INBOUND", date: "04.05.26", status: "AUTH REQ" },
              ].map((invite) => (
                <tr key={invite.name} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-10 py-8">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-slate-900 border border-white/5 rounded-2xl flex items-center justify-center text-white/30 font-black text-sm group-hover:text-brand-400 group-hover:border-brand-500/30 transition-all">
                        {invite.name.charAt(0)}
                      </div>
                      <div>
                         <span className="block font-black text-white uppercase italic tracking-tighter text-lg">{invite.name}</span>
                         <span className="text-[8px] font-bold text-white/10 uppercase tracking-widest">Master ID: TRG-220</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-8 text-[10px] font-black text-white/20 tracking-[0.2em]">{invite.type}</td>
                  <td className="px-10 py-8 text-[10px] font-black text-white/20 tracking-[0.2em]">{invite.date}</td>
                  <td className="px-10 py-8">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        invite.status === "PENDING" ? "bg-amber-500 animate-pulse" : "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]"
                      )} />
                      <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">{invite.status}</span>
                    </div>
                  </td>
                  <td className="px-10 py-8 text-right">
                    {invite.type === "INBOUND" ? (
                      <div className="flex items-center justify-end gap-3">
                        <button 
                          onClick={() => router.push(`/connections/${invite.name.toLowerCase()}/setup`)}
                          className="px-6 py-2.5 bg-white text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-gray-200 transition-all active:scale-95 shadow-2xl shadow-white/10"
                        >
                          Authorize
                        </button>
                        <button className="px-6 py-2.5 bg-white/5 border border-white/10 text-white/40 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/20 transition-all active:scale-95">Decline</button>
                      </div>
                    ) : (
                      <button className="text-[10px] font-black text-white/10 hover:text-rose-500 transition-all uppercase tracking-widest">Abort Handshake</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
