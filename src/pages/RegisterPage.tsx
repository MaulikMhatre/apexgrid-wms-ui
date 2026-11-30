import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, AlertCircle, Shield } from "lucide-react";
import { apiFetch, ApiException, setTokens } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export const RegisterPage: React.FC = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"TECHNICIAN" | "AUDITOR" | "ADMIN">("TECHNICIAN");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    if (password.length < 8) {
      setFieldErrors({ password: ["Password must be at least 8 characters."] });
      return;
    }
    if (password !== confirmPassword) {
      setFieldErrors({ confirm_password: ["Passwords do not match."] });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        access?: string;
        refresh?: string;
        message?: string;
      }>(
        "/api/v1/auth/register/",
        {
          method: "POST",
          body: JSON.stringify({
            username: username.trim().toLowerCase(),
            email: email.trim(),
            role,
            password,
            confirm_password: confirmPassword,
          }),
        },
        false
      );
      if (res.access && res.refresh) {
        setTokens(res.access, res.refresh);
        const loggedIn = await login(username.trim().toLowerCase(), password);
        const target =
          loggedIn.role === "ADMIN"
            ? "/admin"
            : loggedIn.role === "AUDITOR"
            ? "/auditor"
            : "/technician";
        navigate(target, { replace: true });
        return;
      }
      setSuccessMsg(res.message || "Account created.");
    } catch (err) {
      if (err instanceof ApiException) {
        setErrorMsg(err.envelope.message);
        setFieldErrors(err.envelope.field_errors || {});
      } else {
        setErrorMsg("Unable to submit registration. Please try again.");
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
          <div className="flex items-center gap-3.5 mb-6">
            <img
              src="/logo.png"
              alt="ApexGrid Logistics"
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200 shadow-sm"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Operator Registration
              </h1>
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500">
                Admin-approved RBAC provisioning
              </p>
            </div>
          </div>

          {user?.role === "ADMIN" && (
            <div className="mb-4 p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4 shrink-0 text-[#ff5a36]" />
                Signed in as Admin. Provision active users directly:
              </span>
              <Link to="/users" className="font-bold text-[#ff5a36] underline shrink-0">
                Go to /users
              </Link>
            </div>
          )}

        {successMsg ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Account Pending Approval
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">{successMsg}</p>
            <Link
              to="/login"
              className="inline-block mt-2 text-xs font-semibold text-emerald-900 underline"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Role *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "TECHNICIAN" | "AUDITOR" | "ADMIN")}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#ff5a36]"
              >
                <option value="TECHNICIAN">Technician (/technician)</option>
                <option value="AUDITOR">Auditor (/auditor)</option>
                <option value="ADMIN">Admin (/admin)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Username *
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. j_smith"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.username && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.username[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@apexgrid.local"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.email[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.password[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.confirm_password && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.confirm_password[0]}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 min-h-[44px] flex items-center justify-center gap-2"
            >
              {submitting && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {submitting ? "Submitting..." : "Submit Registration"}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-sm text-slate-600">
          <Link to="/" className="hover:text-slate-900 font-medium">
            ← Back to Overview
          </Link>
          <Link to="/login" className="font-bold text-[#ff5a36] hover:underline">
            Sign In
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
};
