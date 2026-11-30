import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { History, Search, RefreshCw, Download } from "lucide-react";
import { apiFetch } from "../lib/api";
import { MovementEvent } from "../types/wms";
import { formatLocalDateTime, formatUtcDateTime } from "../lib/time";

interface MovementsPageResponse {
  count: number;
  page: number;
  page_size: number;
  results: MovementEvent[];
}

export const HistoryPage: React.FC = () => {
  const [movements, setMovements] = useState<MovementEvent[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState<"ALL" | "LOAD" | "UNLOAD">("ALL");
  const [locationFilter, setLocationFilter] = useState<string>("");
  const [search, setSearch] = useState("");

  const bayOptions = [
    "A2", "A3", "A4", "A5",
    "B1", "B2", "B3", "B4", "B5",
    "C1", "C2", "C3", "C4", "C5",
    "D1", "D2", "D3", "D4", "D5",
    "E1", "E2", "E3", "E4", "E5",
  ];

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("page_size", "25");
    if (actionFilter !== "ALL") params.set("action", actionFilter);
    if (locationFilter) params.set("location", locationFilter);
    if (search.trim()) params.set("q", search.trim());

    try {
      const res = await apiFetch<MovementsPageResponse>(
        `/api/v1/warehouse/movements/?${params.toString()}`
      );
      setMovements(res.results || []);
      setTotalCount(res.count || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load movement ledger.");
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, locationFilter, search]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const exportCsv = () => {
    const escapeCell = (val: unknown): string => {
      const raw = String(val ?? "");
      const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const headers = [
      "Action",
      "Pallet Number",
      "Item Name",
      "Quantity",
      "Location",
      "Actor",
      "Timestamp (UTC)",
    ];
    const rows = movements.map((m) =>
      [
        m.action,
        m.pallet_number,
        m.item_name,
        m.quantity,
        m.location_code,
        m.actor,
        m.occurred_at,
      ]
        .map(escapeCell)
        .join(",")
    );
    const csv = [headers.map(escapeCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `apexgrid-movements-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <History className="w-5 h-5 text-slate-700" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Movement Audit Ledger</h1>
            <p className="text-xs text-slate-500">
              Immutable chronological log of LOAD & UNLOAD events ({totalCount} total)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={movements.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={loadHistory}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[40px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(["ALL", "LOAD", "UNLOAD"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setActionFilter(f);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                  actionFilter === f
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by bay location"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="">All Bays</option>
              {bayOptions.map((bay) => (
                <option key={bay} value={bay}>
                  Bay {bay}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter pallet, item, actor..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Pallet #</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Bay</th>
                <th className="px-4 py-3">Operator</th>
                <th className="px-4 py-3">Timestamp (Local / UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading movement ledger...
                  </td>
                </tr>
              ) : movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No movement events found.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${
                          m.action === "LOAD"
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {m.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                      <Link
                        to={`/pallets/${encodeURIComponent(m.pallet_number)}`}
                        className="hover:underline"
                      >
                        {m.pallet_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{m.item_name}</td>
                    <td className="px-4 py-3 font-mono">{m.quantity}</td>
                    <td className="px-4 py-3 font-mono font-bold">
                      <Link to={`/map/bay/${m.location_code}`} className="hover:underline">
                        {m.location_code}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{m.actor}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      <div>{formatLocalDateTime(m.occurred_at)}</div>
                      <div className="text-[10px] text-slate-400">
                        {formatUtcDateTime(m.occurred_at)}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HistoryPage;
