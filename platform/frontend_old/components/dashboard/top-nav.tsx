"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  CreditCard, 
  Network, 
  Terminal,
  MessageSquareWarning,
  Zap,
  Activity,
  User,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMockAuth } from "@/components/providers/mock-provider";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Agent Card", href: "/agent-card", icon: CreditCard },
  { name: "Network", href: "/network", icon: Network },
  { name: "Terminal", href: "/connections", icon: Terminal },
];

export function TopNav() {
  const pathname = usePathname();
  const { user } = useMockAuth();

  return (
    <nav className="h-20 bg-black border-b border-white/10 sticky top-0 z-[100] backdrop-blur-3xl px-8">
      <div className="max-w-[1600px] mx-auto h-full flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center gap-12">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center shadow-[0_0_30px_rgba(68,94,243,0.3)] group-hover:scale-110 transition-all duration-500">
              <span className="text-white font-black text-xl leading-none">A</span>
            </div>
            <span className="font-black text-2xl tracking-tighter uppercase italic text-white select-none">AgentNetwork</span>
          </Link>

          {/* Nav Links */}
          <div className="hidden lg:flex items-center gap-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "px-5 py-2 text-[10px] font-black uppercase tracking-[0.3em] rounded-xl transition-all duration-300",
                    isActive 
                      ? "bg-white/10 text-white shadow-inner border border-white/5" 
                      : "text-white/30 hover:text-white hover:bg-white/5"
                  )}
                >
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right Section: Support, Escalations, User */}
        <div className="flex items-center gap-6">
          {/* Alpha Support Minimal */}
          <div className="hidden xl:flex items-center gap-3 px-4 py-2 bg-brand-600/10 border border-brand-600/20 rounded-xl group cursor-pointer hover:bg-brand-600/20 transition-all">
            <Zap className="w-3.5 h-3.5 text-brand-400 animate-pulse" />
            <span className="text-[9px] font-black text-brand-400 uppercase tracking-widest">Alpha Support Terminal</span>
          </div>

          {/* Escalations Counter */}
          <Link 
            href="/connections/walmart"
            className="flex items-center gap-2.5 px-4 py-2 bg-amber-500/5 border border-amber-500/10 rounded-xl hover:bg-amber-500/10 transition-all group"
          >
            <div className="relative">
               <MessageSquareWarning className="w-4 h-4 text-amber-500" />
               <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
            </div>
            <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest">3 Alerts</span>
          </Link>

          <div className="h-8 w-px bg-white/10 mx-2" />

          {/* User Profile */}
          <div className="flex items-center gap-4 pl-2 group cursor-pointer">
            <div className="text-right hidden sm:block">
               <span className="block text-[10px] font-black text-white uppercase tracking-tight leading-none">{user?.companyName}</span>
               <span className="text-[8px] font-bold text-white/30 uppercase tracking-widest leading-none mt-1">Administrator</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-600 to-indigo-700 flex items-center justify-center border-2 border-white/10 shadow-2xl group-hover:scale-105 transition-all">
               <User className="w-5 h-5 text-white" />
            </div>
            <ChevronDown className="w-4 h-4 text-white/20 group-hover:text-white transition-colors" />
          </div>
        </div>
      </div>
    </nav>
  );
}
