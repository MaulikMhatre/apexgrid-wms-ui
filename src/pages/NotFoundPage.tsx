import React from "react";
import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
        <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 mb-4">
          <Compass className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">404 — Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested warehouse route does not exist.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/map"
            className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
          >
            Warehouse Map
          </Link>
          <Link
            to="/"
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
};
