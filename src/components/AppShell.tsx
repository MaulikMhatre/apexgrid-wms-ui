import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Grid3X3,
  Cpu,
  BarChart3,
  History,
  Users,
  LogOut,
  Menu,
  X,
  Wifi,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useWarehouse } from "../context/WarehouseContext";
import { formatLocalTime } from "../lib/time";

const prefetchRoute = (path: string) => {
  if (path === "/auditor") import("../pages/AuditorPage");
  if (path === "/history") import("../pages/HistoryPage");
  if (path === "/users") import("../pages/UsersPage");
  if (path === "/shuttle") import("../pages/ShuttlePage");
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, hasRole } = useAuth();
  const { state, syncMode, lastSyncedAt, error: syncError, refreshNow } = useWarehouse();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const navItems = [
    { to: "/map", label: "Warehouse Map", icon: Grid3X3, show: true },
    { to: "/shuttle", label: "Shuttle Status", icon: Cpu, show: true },
    { to: "/history", label: "Movement Ledger", icon: History, show: hasRole("ADMIN", "AUDITOR", "TECHNICIAN") },
    { to: "/auditor", label: "Auditor Dashboard", icon: BarChart3, show: hasRole("ADMIN", "AUDITOR") },
    { to: "/users", label: "User Admin", icon: Users, show: hasRole("ADMIN") },
  ].filter((item) => item.show);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/map" className="flex items-center gap-2.5 shrink-0">
              <img
                src="/logo.png"
                alt="ApexGrid Logistics"
                className="w-8 h-8 rounded-lg object-cover shrink-0 border border-emerald-500/30"
              />
              <div className="leading-tight whitespace-nowrap">
                <div className="font-bold text-sm tracking-tight">ApexGrid Logistics</div>
                <div className="text-[10px] text-slate-400 font-mono font-semibold tracking-wider">5×5 AUTOMATED WMS</div>
              </div>
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-1 h-full min-w-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onMouseEnter={() => prefetchRoute(item.to)}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-2.5 h-full border-b-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? "border-emerald-400 text-white"
                        : "border-transparent text-slate-300 hover:text-white hover:border-slate-700"
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-[11px] font-mono whitespace-nowrap shrink-0 tabular-nums"
              title="Real-time synchronization status"
            >
              {syncMode === "WS_LIVE" ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <Wifi className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="text-emerald-300 font-semibold">LIVE</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3 h-3 text-amber-400 animate-spin shrink-0" />
                  <span className="text-amber-300 font-semibold">POLL 4s</span>
                </>
              )}
              <span className="text-slate-600">|</span>
              <span className="text-slate-300">{formatLocalTime(lastSyncedAt)}</span>
              {state && (
                <>
                  <span className="hidden xl:inline text-slate-600">|</span>
                  <span className="hidden xl:inline text-slate-400">#{state.revision}</span>
                </>
              )}
            </div>

            {user && (
              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden xl:block text-right leading-tight whitespace-nowrap">
                  <div className="text-xs font-semibold text-white">{user.username}</div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                    {user.role}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium min-h-[36px] whitespace-nowrap shrink-0 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {mobileOpen && (
          <>
            <div
              className="fixed inset-0 top-14 z-20 bg-slate-950/50 lg:hidden"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-30 lg:hidden border-t border-slate-800 bg-slate-900 px-4 py-3 space-y-2 shadow-xl">
              {user && (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800/70 border border-slate-800">
                  <div>
                    <div className="text-xs font-semibold text-white">{user.username}</div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                      {user.role}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    Sign out
                  </button>
                </div>
              )}

              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onMouseEnter={() => prefetchRoute(item.to)}
                      onFocus={() => prefetchRoute(item.to)}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] whitespace-nowrap ${
                          isActive ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-800/60"
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </header>

      {syncError && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <span>
              <span className="font-semibold">Sync warning:</span> {syncError} (data may be stale)
            </span>
            <button
              type="button"
              onClick={refreshNow}
              className="font-semibold underline hover:text-amber-950 whitespace-nowrap shrink-0"
            >
              Retry sync
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
};
