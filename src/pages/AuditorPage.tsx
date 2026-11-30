import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Download, Info, RefreshCw, Search } from "lucide-react";
import { apiFetch } from "../lib/api";
import { AuditorDashboardData } from "../types/wms";
import { formatDwellAge, formatLocalDateTime } from "../lib/time";
import { useWarehouse } from "../context/WarehouseContext";

export const AuditorPage: React.FC = () => {
  const { state: warehouseState } = useWarehouse();
  const [data, setData] = useState<AuditorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AuditorDashboardData>("/api/v1/auditor/dashboard/");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load auditor dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const filteredPallets = (data?.active_pallets || []).filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.pallet_number.toLowerCase().includes(q) ||
      p.item_name.toLowerCase().includes(q) ||
      p.barcode.toLowerCase().includes(q) ||
      (p.location_code || "").toLowerCase().includes(q)
    );
  });

  const utilizationPct = data ? Math.round((data.occupied_count / data.total_capacity) * 100) : 0;

  const exportCsv = () => {
    const escapeCell = (val: unknown): string => {
      const raw = String(val ?? "");
      const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const headers = [
      "Bay",
      "Pallet Number",
      "Barcode",
      "Item Name",
      "Quantity",
      "Loaded By",
      "Loaded At (UTC)",
    ];
    const rows = filteredPallets.map((p) =>
      [
        p.location_code || "",
        p.pallet_number,
        p.barcode,
        p.item_name,
        p.quantity,
        p.loaded_by,
        p.loaded_at,
      ]
        .map(escapeCell)
        .join(",")
    );
    const csv = [headers.map(escapeCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "apexgrid-active-inventory.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Auditor Analytics Dashboard</h1>
          <p className="text-xs text-slate-500">
            Read-only capacity telemetry & 7-day occupancy trend
            {warehouseState ? ` • Revision #${warehouseState.revision}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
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

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Occupied Bays
              </div>
              <div className="mt-2 text-3xl font-bold font-mono text-rose-600">
                {data.occupied_count} <span className="text-base text-slate-400">/ {data.total_capacity}</span>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Free Bays
              </div>
              <div className="mt-2 text-3xl font-bold font-mono text-emerald-600">
                {data.free_count} <span className="text-base text-slate-400">/ {data.total_capacity}</span>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Floor Utilization
              </div>
              <div className="mt-2 text-3xl font-bold font-mono text-slate-900">
                {utilizationPct}%
              </div>
            </div>
          </div>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-slate-700" />
                <h2 className="font-semibold text-slate-900">7-Day Occupancy vs. Free Capacity</h2>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-rose-500" /> Occupied
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-400" /> Free
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Daily bars show occupied vs. free bays across the 24 storage bays (<span className="font-mono">A2–E5</span>; transfer point <span className="font-mono">A1</span> is excluded). Historical daily snapshots are combined with today&apos;s live floor occupancy.
            </p>

            <div className="grid grid-cols-7 gap-2 sm:gap-4 pt-2 items-end h-52">
              {data.history_7_days.map((day) => {
                const occPct = (day.occupied_count / 24) * 100;
                const freePct = (day.free_count / 24) * 100;
                return (
                  <div key={day.date} className="flex flex-col items-center h-full justify-end gap-1.5">
                    <div className="text-[11px] font-mono font-semibold text-slate-700">
                      {day.occupied_count}/24
                    </div>
                    <div className="w-full max-w-[44px] h-36 rounded-lg overflow-hidden border border-slate-200 flex flex-col-reverse bg-slate-100">
                      <div
                        className="bg-rose-500 transition-all"
                        style={{ height: `${occPct}%` }}
                        title={`Occupied: ${day.occupied_count}`}
                      />
                      <div
                        className="bg-emerald-400 transition-all"
                        style={{ height: `${freePct}%` }}
                        title={`Free: ${day.free_count}`}
                      />
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {day.date.slice(5)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                <strong>Methodology:</strong> Each bar represents end-of-day occupied vs. free
                storage slots out of 24 physical bays (A2–E5). Today&apos;s bar updates
                atomically in real time with every Load and Unload transaction.
              </span>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-900">
                Active Stored Inventory ({filteredPallets.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search pallet, item, bay..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={filteredPallets.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 min-h-[36px]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Bay</th>
                    <th className="px-4 py-3">Pallet #</th>
                    <th className="px-4 py-3">Item Name</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Loaded By</th>
                    <th className="px-4 py-3">Loaded At</th>
                    <th className="px-4 py-3">Dwell</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPallets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No active pallets match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPallets.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          <Link to={`/map/bay/${p.location_code}`} className="hover:underline">
                            {p.location_code}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                          <Link
                            to={`/pallets/${encodeURIComponent(p.pallet_number)}`}
                            className="hover:underline"
                          >
                            {p.pallet_number}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-slate-800">{p.item_name}</td>
                        <td className="px-4 py-3 font-mono">{p.quantity}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">{p.loaded_by}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">
                          {formatLocalDateTime(p.loaded_at)}
                        </td>
                        <td className="px-4 py-3 font-mono font-medium text-slate-900">
                          {formatDwellAge(p.loaded_at)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default AuditorPage;
