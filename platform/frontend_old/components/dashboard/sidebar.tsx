"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  CreditCard, 
  Network, 
  MessageSquareWarning,
  ChevronRight,
  Zap,
  Terminal,
  Activity,
  ShieldCheck,
  Building2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMockAuth } from "@/components/providers/mock-provider";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Agent Card", href: "/agent-card", icon: CreditCard },
  { name: "Network", href: "/network", icon: Network },
  { name: "Activity", href: "/connections", icon: Terminal },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useMockAuth();

  return (
    <aside className="w-80 bg-white border-r border-gray-100 flex flex-col h-full z-50">
      <div className="p-10 pb-6">
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="w-10 h-10 bg-slate-950 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-all">
            <span className="text-white font-bold text-xl leading-none">A</span>
          </div>
          <span className="font-extrabold text-2xl tracking-tighter text-slate-950">AgentNetwork</span>
        </Link>
      </div>

      <div className="px-8 py-6">
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-gray-100 group cursor-pointer hover:bg-slate-100 transition-all">
          <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center border border-gray-200 text-slate-950 font-bold">
            {user?.companyName.charAt(0)}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-bold text-slate-950 truncate tracking-tight">{user?.companyName}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">{user?.name}</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-8 space-y-1.5">
        <span className="block px-4 py-2 text-[10px] font-bold text-slate-300 uppercase tracking-[0.3em] mb-2">Protocol Menu</span>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-4 px-4 py-3 text-sm font-bold rounded-xl transition-all",
                isActive 
                  ? "bg-slate-950 text-white shadow-xl shadow-slate-200" 
                  : "text-slate-500 hover:text-slate-950 hover:bg-slate-50"
              )}
            >
              <Icon className={cn("w-4.5 h-4.5", isActive ? "text-white" : "text-slate-400")} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-8 space-y-6">
        <Link 
          href="/connections/walmart" 
          className="flex items-center justify-between p-5 rounded-2xl border border-amber-100 bg-amber-50/50 hover:bg-amber-50 transition-colors group"
        >
          <div className="flex items-center gap-4">
            <div className="relative">
              <MessageSquareWarning className="w-6 h-6 text-amber-500" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-tight">Escalations</span>
              <span className="text-[9px] font-bold text-amber-600 uppercase tracking-widest">3 Items</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-amber-300 group-hover:text-amber-500 transition-transform group-hover:translate-x-1" />
        </Link>

        <div className="p-6 bg-brand-600 rounded-2xl space-y-4 relative overflow-hidden group cursor-pointer shadow-xl shadow-brand-100 active:scale-95 transition-all">
          <div className="relative z-10">
            <span className="text-[10px] font-bold text-white uppercase tracking-[0.2em]">Alpha Support</span>
            <p className="text-xs text-white font-bold mt-2 leading-relaxed tracking-tight">Access the specialized A2A support terminal.</p>
          </div>
          <div className="flex items-center justify-between relative z-10 pt-2">
             <span className="text-[10px] font-bold text-white uppercase bg-black/10 px-3 py-1.5 rounded-lg">Open Terminal</span>
             <Activity className="w-4 h-4 text-white/50" />
          </div>
          <Zap className="absolute -bottom-6 -right-6 w-24 h-24 text-white/10 rotate-12 group-hover:scale-110 transition-transform" />
        </div>
      </div>
    </aside>
  );
}
