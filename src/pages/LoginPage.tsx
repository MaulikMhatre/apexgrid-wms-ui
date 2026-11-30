import React, { useState } from "react";
import { Link, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Lock, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiException } from "../lib/api";

export const LoginPage: React.FC = () => {
  const { user, login, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
  const roleHome = (role: string) =>
    role === "ADMIN" ? "/admin" : role === "AUDITOR" ? "/auditor" : "/technician";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (user) {
    return <Navigate to={fromState || roleHome(user.role)} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg("Username and password are required.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    clearSessionExpired();
    try {
      const loggedIn = await login(username.trim().toLowerCase(), password);
      navigate(fromState || roleHome(loggedIn.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiException) {
        setErrorMsg(err.envelope.message);
      } else {
        setErrorMsg("Unable to sign in. Check your credentials and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#14171c] via-[#1e2530] to-[#14171c] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden selection:bg-[#ff5a36] selection:text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 -left-24 w-[440px] h-[440px] rounded-full bg-slate-500/15 blur-[120px]" />
        <div className="absolute -bottom-32 -right-24 w-[400px] h-[400px] rounded-full bg-[#ff5a36]/15 blur-[120px]" />
      </div>

      <div className="animate-fade-up relative z-10 w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-slate-700 via-slate-500 to-[#ff5a36]" />
        <div className="p-7 sm:p-9">
          <div className="flex items-center gap-3.5 mb-7">
            <img
              src="/logo.png"
              alt="ApexGrid Logistics"
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200 shadow-sm"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Operator Sign In
              </h1>
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500">
                ApexGrid 5×5 Automated WMS
              </p>
            </div>
          </div>

          {sessionExpired && !errorMsg && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>Your session expired. Please sign in again to continue.</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. demo_technician"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-base focus:outline-none focus:ring-2 focus:ring-[#ff5a36] focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 min-h-[44px] flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-sm text-slate-600">
          <Link to="/" className="hover:text-slate-900 font-medium">
            ← Back to Overview
          </Link>
          <Link to="/register" className="font-bold text-[#ff5a36] hover:underline">
            Request Access
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
};
