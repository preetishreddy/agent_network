"use client";

import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  ArrowUpRight,
  MoreHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

const connections = [
  { id: "walmart", name: "Walmart", status: "Active", industry: "Retail", messages: 5821, lastActive: "2m ago", color: "bg-blue-500" },
  { id: "smallshop", name: "SmallShop", status: "Active", industry: "Electronics", messages: 1242, lastActive: "15m ago", color: "bg-green-500" },
  { id: "freightco", name: "FreightCo", status: "Active", industry: "Logistics", messages: 2441, lastActive: "1h ago", color: "bg-purple-500" },
  { id: "target", name: "Target Corp", status: "Pending", industry: "Retail", messages: 0, lastActive: "N/A", color: "bg-rose-400" },
];

export default function ConnectionsListPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Connections</h1>
          <p className="text-gray-500 font-medium">Manage and monitor all your partner agent relationships.</p>
        </div>
        <Link 
          href="/connect" 
          className="dovetail-button-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> New Connection
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="flex items-center gap-4 py-2 border-b border-gray-100">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search connections..." 
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-brand-500/10 transition-all"
          />
        </div>
        <button className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
          <Filter className="w-4 h-4" /> Status: All
        </button>
      </div>

      {/* Grid View */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {connections.map((conn) => (
          <Link 
            key={conn.id} 
            href={`/connections/${conn.id}`}
            className="dovetail-card group hover:border-brand-200 hover:shadow-md transition-all duration-300"
          >
            <div className="p-6 space-y-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-inner", conn.color)}>
                    {conn.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 group-hover:text-brand-600 transition-colors">{conn.name}</h3>
                    <p className="text-xs text-gray-500 font-medium">{conn.industry}</p>
                  </div>
                </div>
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider",
                  conn.status === "Active" ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                )}>
                  {conn.status.toUpperCase()}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400 font-medium">Activity</span>
                  <span className="text-gray-900 font-bold">{conn.messages.toLocaleString()} msgs</span>
                </div>
                <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className={cn("h-full rounded-full", conn.status === "Active" ? "bg-brand-500" : "bg-gray-300")}
                    style={{ width: conn.messages > 0 ? '65%' : '0%' }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-2">
                <span className="text-gray-400 font-medium italic">Active {conn.lastActive}</span>
                <div className="flex items-center gap-1 text-brand-600 font-bold group-hover:translate-x-0.5 transition-transform">
                  Manage <ArrowUpRight className="w-3 h-3" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
