import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Grid3X3, ShieldCheck, Zap, BarChart3 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="ApexGrid Logistics"
              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-emerald-500/30"
            />
            <span className="font-bold tracking-tight">ApexGrid Logistics</span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/map"
                className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors"
              >
                Open Floor Map
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="px-3 py-2 text-sm text-slate-300 hover:text-white transition-colors"
                >
                  Request Access
                </Link>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors"
                >
                  Operator Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 flex flex-col justify-center">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-emerald-400 font-mono text-xs mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            5×5 AUTOMATED MICRO-FULFILLMENT SYSTEM
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            Deterministic, Real-Time Warehouse Control.
          </h1>
          <p className="mt-5 text-lg text-slate-400 leading-relaxed">
            ApexGrid Logistics coordinates shuttle <span className="font-mono text-slate-200">SH-01</span> across
            24 high-density storage bays (<span className="font-mono text-slate-200">A2–E5</span>) and transfer
            point <span className="font-mono text-slate-200">A1</span> with ACID-locked transactions,
            WebSocket synchronization, and full chain-of-custody auditing.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to={user ? "/map" : "/login"}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[44px]"
            >
              {user ? "Launch Warehouse Map" : "Sign In to Console"}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-medium text-sm hover:bg-slate-800 transition-colors min-h-[44px]"
            >
              Request Operator Access
            </Link>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Grid3X3,
              title: "5×5 Floor Topology",
              desc: "24 storable bays (A2–E5) with dedicated A1 transfer point protection.",
            },
            {
              icon: Zap,
              title: "Sub-5s Live Sync",
              desc: "WebSocket push with automatic 4s visibility-aware polling fallback.",
            },
            {
              icon: ShieldCheck,
              title: "Server-Enforced RBAC",
              desc: "Strict Admin, Technician, and Auditor role boundaries.",
            },
            {
              icon: BarChart3,
              title: "7-Day Audit Trail",
              desc: "Immutable movement ledger and daily occupancy analytics.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800"
              >
                <Icon className="w-5 h-5 text-emerald-400 mb-3" />
                <h3 className="font-semibold text-white text-sm">{feat.title}</h3>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
