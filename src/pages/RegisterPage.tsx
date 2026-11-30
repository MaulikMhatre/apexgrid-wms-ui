import React, { useState } from "react";
import { Link } from "react-router-dom";
import { UserPlus, CheckCircle2, AlertCircle, Shield } from "lucide-react";
import { apiFetch, ApiException } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export const RegisterPage: React.FC = () => {
  const { user } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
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
      const res = await apiFetch<{ message: string }>(
        "/api/v1/auth/register/",
        {
          method: "POST",
          body: JSON.stringify({
            username: username.trim().toLowerCase(),
            email: email.trim(),
            password,
            confirm_password: confirmPassword,
          }),
        },
        false
      );
      setSuccessMsg(res.message);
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-lg bg-slate-900 flex items-center justify-center text-emerald-400">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Operator Registration</h1>
            <p className="text-xs text-slate-500">Admin-approved RBAC provisioning</p>
          </div>
        </div>

        {user?.role === "ADMIN" && (
          <div className="mb-4 p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="w-4 h-4 shrink-0" />
              Signed in as Admin. Provision active users directly:
            </span>
            <Link to="/users" className="font-semibold underline shrink-0">
              Go to /users
            </Link>
          </div>
        )}

        {successMsg ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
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

            <p className="text-xs text-slate-600 leading-relaxed">
              Self-registered accounts are created in a <span className="font-mono font-semibold">PENDING</span>{" "}
              (inactive) state until an Administrator activates them and assigns a role in{" "}
              <span className="font-mono">/users</span>.
            </p>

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

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <Link to="/" className="hover:text-slate-900">
            ← Back to Overview
          </Link>
          <Link to="/login" className="font-medium text-slate-900 hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
