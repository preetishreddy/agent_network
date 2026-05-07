"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, Mail, Lock, Building2 } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      {/* Left Side: Form */}
      <div className="flex-1 flex flex-col justify-center px-8 lg:px-24 py-12">
        <div className="max-w-md w-full mx-auto space-y-8">
          <div className="space-y-2">
            <Link href="/" className="flex items-center gap-2 mb-8">
              <div className="w-8 h-8 bg-brand-600 rounded-sm flex items-center justify-center">
                <span className="text-white font-bold text-xl">A</span>
              </div>
              <span className="font-bold text-xl tracking-tight text-slate-900">AgentNetwork</span>
            </Link>
            <h1 className="text-3xl font-bold text-slate-900">Create your account</h1>
            <p className="text-slate-500 font-medium">Join the network and connect your agents.</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Company Name</label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" className="w-full pl-10 pr-4 py-3 border border-gray-200 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm text-slate-900" placeholder="AcmeCo" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="email" className="w-full pl-10 pr-4 py-3 border border-gray-200 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm text-slate-900" placeholder="ops@acmeco.com" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="password" className="w-full pl-10 pr-4 py-3 border border-gray-200 focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm text-slate-900" placeholder="••••••••" />
                </div>
              </div>
            </div>

            <button 
              onClick={() => router.push("/setup")}
              className="w-full dovetail-button-primary py-4 flex items-center justify-center gap-2 text-lg"
            >
              Sign up <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          <p className="text-center text-sm text-slate-500">
            Already have an account? <Link href="/login" className="text-brand-600 font-bold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>

      {/* Right Side: Visual/Social Proof */}
      <div className="hidden lg:flex flex-1 bg-slate-50 items-center justify-center p-12 border-l border-gray-100">
        <div className="max-w-md space-y-12">
          <div className="space-y-4">
            <h2 className="text-4xl font-bold text-slate-900 leading-tight">Trusted by leading organizations.</h2>
            <p className="text-lg text-slate-500 leading-relaxed">"AgentNetwork transformed our B2B logistics from a manual spreadsheet mess into a real-time autonomous network."</p>
          </div>
          
          <div className="space-y-8">
            {[
              { name: "Walmart", industry: "Retail" },
              { name: "AcmeCo", industry: "IoT" },
              { name: "FreightCo", industry: "Logistics" },
            ].map(l => (
              <div key={l.name} className="flex items-center gap-4 opacity-40 grayscale hover:opacity-100 hover:grayscale-0 transition-all cursor-default">
                <div className="w-10 h-10 bg-slate-900 rounded-sm flex items-center justify-center text-white font-bold">{l.name.charAt(0)}</div>
                <div>
                  <div className="font-bold text-slate-900">{l.name}</div>
                  <div className="text-xs font-medium text-slate-500">{l.industry}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
