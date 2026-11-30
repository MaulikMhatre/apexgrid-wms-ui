import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cpu, BatteryCharging, MapPin, Clock, RefreshCw, Grid3X3, History } from "lucide-react";
import { apiFetch } from "../lib/api";
import { ShuttleStatus } from "../types/wms";
import { formatLocalDateTime, formatUtcDateTime } from "../lib/time";
import { useWarehouse } from "../context/WarehouseContext";
import { useAuth } from "../context/AuthContext";

export const ShuttlePage: React.FC = () => {
  const { state: warehouseState } = useWarehouse();
  const { hasRole } = useAuth();
  const [shuttle, setShuttle] = useState<ShuttleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShuttle = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<ShuttleStatus>("/api/v1/shuttle/");
      setShuttle(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load shuttle telemetry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShuttle();
  }, []);

  if (loading && !shuttle) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 h-64 animate-pulse" />
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Shuttle Telemetry</h1>
          <p className="text-xs text-slate-500">Real-time database-persisted shuttle state</p>
        </div>
        <button
          type="button"
          onClick={loadShuttle}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[40px]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {shuttle && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-mono uppercase text-slate-500">Shuttle Unit</div>
                <div className="text-2xl font-bold font-mono text-slate-900">
                  {shuttle.identifier}
                </div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 font-mono text-xs font-semibold">
              {shuttle.status}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <BatteryCharging className="w-4 h-4 text-emerald-600" />
                Battery Level
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900">{shuttle.battery_pct}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className={`h-full transition-all ${
                  shuttle.battery_pct >= 50
                    ? "bg-emerald-500"
                    : shuttle.battery_pct >= 20
                    ? "bg-amber-500"
                    : "bg-rose-500"
                }`}
                style={{ width: `${shuttle.battery_pct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                <MapPin className="w-3.5 h-3.5" />
                Last Serviced Bay
              </div>
              <Link
                to={`/map/bay/${shuttle.last_location_code}`}
                className="text-lg font-bold font-mono text-slate-900 hover:underline inline-block"
              >
                {shuttle.last_location_code}
              </Link>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                <Clock className="w-3.5 h-3.5" />
                Last DB Sync
              </div>
              <div className="text-xs font-mono font-semibold tabular-nums text-slate-900">
                {formatLocalDateTime(shuttle.updated_at)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                {formatUtcDateTime(shuttle.updated_at)}
              </div>
            </div>
          </div>

          {warehouseState && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-slate-600">
                <span className="font-semibold text-slate-900">Floor Summary:</span>{" "}
                <span className="font-mono font-bold text-rose-700 tabular-nums">
                  {warehouseState.summary.occupied_count}
                </span>{" "}
                Occupied /{" "}
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {warehouseState.summary.free_count}
                </span>{" "}
                Free bays
              </div>
              <span className="font-mono text-slate-500 tabular-nums">
                Revision #{warehouseState.revision}
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 min-h-[40px]"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              Open Warehouse Map
            </Link>
            {hasRole("ADMIN", "AUDITOR", "TECHNICIAN") && (
              <Link
                to="/history"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[40px]"
              >
                <History className="w-3.5 h-3.5" />
                Movement Ledger
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ShuttlePage;
