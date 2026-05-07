"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white flex flex-col justify-center px-8 lg:px-24 py-12">
      <div className="max-w-md w-full mx-auto space-y-8">
        <div className="space-y-2">
          <Link href="/" className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-brand-600 rounded-sm flex items-center justify-center">
              <span className="text-white font-bold text-xl">A</span>
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">AgentNetwork</span>
          </Link>
          <h1 className="text-3xl font-bold text-slate-900">Sign in</h1>
          <p className="text-slate-500 font-medium">Welcome back. Enter your credentials to access your dashboard.</p>
        </div>

        <div className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="email" className="w-full pl-10 pr-4 py-3 border border-gray-200 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="ops@acmeco.com" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Password</label>
                <Link href="#" className="text-xs font-bold text-brand-600 hover:underline">Forgot?</Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="password" className="w-full pl-10 pr-4 py-3 border border-gray-200 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm" placeholder="••••••••" />
              </div>
            </div>
          </div>

          <button 
            onClick={() => router.push("/dashboard")}
            className="w-full dovetail-button-primary py-4 flex items-center justify-center gap-2 text-lg font-bold shadow-lg shadow-brand-50"
          >
            Sign in <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <p className="text-center text-sm text-slate-500">
          Don't have an account? <Link href="/signup" className="text-brand-600 font-bold hover:underline">Create one</Link>
        </p>
      </div>
    </div>
  );
}
