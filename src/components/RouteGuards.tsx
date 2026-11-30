import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { UserRole } from "../types/wms";
import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-slate-900 border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-slate-600">Verifying operator session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export const RoleGate: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto mt-16 bg-white border border-rose-200 rounded-xl p-8 text-center shadow-sm">
        <div className="mx-auto w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900">403 — Access Restricted</h2>
        <p className="mt-2 text-sm text-slate-600">
          Your current role (<span className="font-mono font-semibold">{user?.role}</span>) does not
          have permission to view this section.
        </p>
        <Link
          to="/map"
          className="mt-6 inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
        >
          Return to Warehouse Map
        </Link>
      </div>
    );
  }

  return <>{children}</>;
};
