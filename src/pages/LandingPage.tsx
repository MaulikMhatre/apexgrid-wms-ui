import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  Lock,
  Cpu,
  ArrowLeftRight,
  CheckCircle2,
  Package,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const PREVIEW_CELLS = [
  { code: "A1", state: "TRANSFER" },
  { code: "B1", state: "OCCUPIED" },
  { code: "C1", state: "FREE" },
  { code: "D1", state: "OCCUPIED" },
  { code: "E1", state: "FREE" },
  { code: "A2", state: "FREE" },
  { code: "B2", state: "OCCUPIED" },
  { code: "C2", state: "FREE" },
  { code: "D2", state: "FREE" },
  { code: "E2", state: "OCCUPIED" },
  { code: "A3", state: "OCCUPIED" },
  { code: "B3", state: "FREE" },
  { code: "C3", state: "OCCUPIED" },
  { code: "D3", state: "FREE" },
  { code: "E3", state: "FREE" },
] as const;

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col selection:bg-lime-400 selection:text-[#060913] relative overflow-x-hidden">
      {/* Subtle Cobalt & Acid-Lime Ambient Glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-blue-600/15 blur-[130px]" />
        <div className="absolute top-1/3 -right-32 w-[420px] h-[420px] rounded-full bg-lime-400/10 blur-[130px]" />
      </div>

      {/* Top Bar */}
      <header className="border-b border-blue-950/70 bg-[#060913]/85 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="/logo.png"
              alt="ApexGrid Logistics"
              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-lime-400/40 shadow-[0_0_15px_rgba(163,230,53,0.18)]"
            />
            <div className="leading-tight whitespace-nowrap">
              <div className="font-bold text-sm tracking-tight text-white">ApexGrid Logistics</div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-widest text-blue-400">
                5×5 Automated WMS
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <Link
                to="/map"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-lime-400 text-[#060913] font-bold text-xs sm:text-sm hover:bg-lime-300 transition-all duration-200 hover:shadow-[0_0_20px_rgba(163,230,53,0.35)] whitespace-nowrap"
              >
                Open Floor Map
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="px-3 py-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-lime-300 transition-colors whitespace-nowrap"
                >
                  Request Access
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lime-400 text-[#060913] font-bold text-xs sm:text-sm hover:bg-lime-300 transition-all duration-200 hover:shadow-[0_0_20px_rgba(163,230,53,0.35)] whitespace-nowrap"
                >
                  Operator Sign In
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 relative z-10">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/60 border border-blue-800/70 text-lime-400 font-mono text-[11px] font-semibold tracking-wider uppercase">
                <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
                Deterministic Micro-Fulfillment Control
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-white leading-[1.06]">
                Precision Control for{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-300 to-lime-400">
                  5×5 Automated
                </span>{" "}
                Warehousing.
              </h1>

              <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl">
                ApexGrid Logistics coordinates shuttle{" "}
                <span className="font-mono font-semibold text-lime-300">SH-01</span> across{" "}
                <span className="font-mono font-semibold text-white">24</span> high-density storage
                bays (<span className="font-mono font-semibold text-blue-300">A2–E5</span>) and
                transfer portal{" "}
                <span className="font-mono font-semibold text-blue-300">A1</span> with ACID-locked
                transactions, real-time WebSocket sync, and immutable chain-of-custody auditing.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {user ? (
                  <Link
                    to="/map"
                    className="group inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lime-400 text-[#060913] font-bold text-sm hover:bg-lime-300 transition-all duration-200 hover:shadow-[0_0_24px_rgba(163,230,53,0.4)]"
                  >
                    Launch Operations Console
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="group inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lime-400 text-[#060913] font-bold text-sm hover:bg-lime-300 transition-all duration-200 hover:shadow-[0_0_24px_rgba(163,230,53,0.4)]"
                    >
                      Operator Sign In
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0a0f1f] border border-blue-800/80 text-blue-200 font-semibold text-sm hover:bg-blue-950/60 hover:border-blue-600 transition-all duration-200"
                    >
                      Request Operator Access
                    </Link>
                  </>
                )}
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-blue-950/80 max-w-lg">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono text-white tabular-nums">
                    24 + 1
                  </div>
                  <div className="text-xs text-slate-400">Storage & Transfer Bays</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono text-lime-400 tabular-nums">
                    ACID
                  </div>
                  <div className="text-xs text-slate-400">Atomic Bay Locking</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono text-blue-400 tabular-nums">
                    WS / 4s
                  </div>
                  <div className="text-xs text-slate-400">Live Floor Telemetry</div>
                </div>
              </div>
            </div>

            {/* Right: Industrial Telemetry Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#0a0f1f] border border-blue-900/70 shadow-[0_20px_60px_rgba(37,99,235,0.18)] overflow-hidden transition-transform duration-300 hover:-translate-y-1">
                <div className="px-4 py-3 border-b border-blue-900/60 flex items-center justify-between bg-[#080d1a]">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-blue-400" />
                    <span className="font-mono text-xs font-bold text-slate-200">
                      FLOOR MATRIX PREVIEW
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-lime-400/10 border border-lime-400/40 text-lime-400 font-mono text-[10px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
                    SH-01 ONLINE
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-5 gap-2">
                    {PREVIEW_CELLS.map((cell) => {
                      const isTransfer = cell.state === "TRANSFER";
                      const isOccupied = cell.state === "OCCUPIED";
                      return (
                        <div
                          key={cell.code}
                          className={`p-2 rounded-lg border text-left transition-all duration-200 hover:scale-[1.03] ${isTransfer
                            ? "bg-blue-600/20 border-blue-500/70 text-blue-200 shadow-[0_0_12px_rgba(59,130,246,0.2)]"
                            : isOccupied
                              ? "bg-slate-900/90 border-blue-900/70 text-slate-200"
                              : "bg-lime-400/10 border-lime-400/40 border-dashed text-lime-300"
                            }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-extrabold">{cell.code}</span>
                            {isTransfer && <ArrowLeftRight className="w-3 h-3 text-blue-400" />}
                            {isOccupied && <Package className="w-3 h-3 text-blue-400" />}
                            {!isTransfer && !isOccupied && (
                              <CheckCircle2 className="w-3 h-3 text-lime-400" />
                            )}
                          </div>
                          <div className="mt-1.5 font-mono text-[9px] font-bold uppercase tracking-wider opacity-85">
                            {cell.state}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-blue-900/50 flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                    <span>TRANSFER PORTAL: A1</span>
                    <span className="text-lime-400">STORAGE: A2–E5</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="border-t border-blue-950/80 bg-[#080d1a]/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#0a0f1f] border border-blue-900/60 space-y-2.5 transition-all duration-200 hover:border-lime-400/50 hover:-translate-y-0.5">
              <div className="w-9 h-9 rounded-lg bg-lime-400/10 border border-lime-400/30 flex items-center justify-center text-lime-400">
                <Lock className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-white">ACID Bay & Idempotency Locking</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Every <span className="font-mono text-lime-300">LOAD</span> and{" "}
                <span className="font-mono text-lime-300">UNLOAD</span> executes inside an atomic
                database transaction with collision checks and{" "}
                <span className="font-mono text-blue-300">X-Idempotency-Key</span> replay safety.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0a0f1f] border border-blue-900/60 space-y-2.5 transition-all duration-200 hover:border-blue-500/60 hover:-translate-y-0.5">
              <div className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Zap className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-white">Real-Time WebSocket + 4s Fallback</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Multi-operator floor views stay synchronized via Django Channels WebSockets with
                automatic 4-second polling fallback and revision deduplication.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0a0f1f] border border-blue-900/60 space-y-2.5 transition-all duration-200 hover:border-lime-400/50 hover:-translate-y-0.5">
              <div className="w-9 h-9 rounded-lg bg-lime-400/10 border border-lime-400/30 flex items-center justify-center text-lime-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-white">Strict RBAC & Audit Ledger</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Enforces <span className="font-mono text-blue-300">ADMIN</span>,{" "}
                <span className="font-mono text-blue-300">TECHNICIAN</span>, and{" "}
                <span className="font-mono text-blue-300">AUDITOR</span> permissions with an
                immutable movement ledger and safe CSV export.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-blue-950/80 py-6 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 font-mono">
          <span>APEXGRID LOGISTICS — 5×5 AUTOMATED WMS</span>
          <span className="text-blue-400/80">A1 TRANSFER • A2–E5 STORAGE • SH-01 SHUTTLE</span>
        </div>
      </footer>
    </div>
  );
};
