import React, { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  PackagePlus,
  PackageMinus,
  ArrowLeftRight,
  ExternalLink,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
} from "lucide-react";
import { useWarehouse } from "../context/WarehouseContext";
import { useAuth } from "../context/AuthContext";
import { GridCellTile } from "../components/GridCellTile";
import { LoadPalletModal } from "../components/LoadPalletModal";
import { UnloadConfirmModal } from "../components/UnloadConfirmModal";
import { formatDwellAge, formatLocalDateTime, formatUtcDateTime } from "../lib/time";
import { WarehouseState } from "../types/wms";

export const MapPage: React.FC = () => {
  const { locationCode } = useParams<{ locationCode?: string }>();
  const navigate = useNavigate();
  const { state, loading, error, applySnapshot, refreshNow } = useWarehouse();
  const { hasRole } = useAuth();

  const canMutate = hasRole("ADMIN", "TECHNICIAN");
  const selectedCode = locationCode ? locationCode.toUpperCase() : null;

  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [loadInitialBay, setLoadInitialBay] = useState("");
  const [unloadModalOpen, setUnloadModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OCCUPIED" | "FREE" | "TRANSFER">("ALL");
  const [floorQuery, setFloorQuery] = useState("");
  const [receipt, setReceipt] = useState<{
    action: "LOAD" | "UNLOAD";
    palletNumber: string;
    location: string;
    timestamp: string;
  } | null>(null);

  const selectedCell = useMemo(() => {
    if (!state || !selectedCode) return null;
    return state.locations.find((l) => l.code === selectedCode) || null;
  }, [state, selectedCode]);

  const freeLocations = useMemo(() => {
    if (!state) return [];
    return state.locations.filter((l) => l.state === "FREE").map((l) => l.code);
  }, [state]);

  // Sort cells row-first (1..5), then col (A..E) so CSS grid-cols-5 renders A1 B1 C1 D1 E1
  const orderedCells = useMemo(() => {
    if (!state) return [];
    return [...state.locations].sort((a, b) => {
      if (a.row !== b.row) return a.row - b.row;
      return a.col.localeCompare(b.col);
    });
  }, [state]);

  const isCellMatching = (cell: WarehouseState["locations"][number]) => {
    if (statusFilter !== "ALL" && cell.state !== statusFilter) return false;
    const q = floorQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      cell.code.toLowerCase().includes(q) ||
      (cell.pallet?.pallet_number.toLowerCase().includes(q) ?? false) ||
      (cell.pallet?.barcode.toLowerCase().includes(q) ?? false) ||
      (cell.pallet?.item_name.toLowerCase().includes(q) ?? false)
    );
  };

  const hasActiveFilter = statusFilter !== "ALL" || floorQuery.trim().length > 0;

  const handleFloorSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const q = floorQuery.trim().toUpperCase();
    if (!q) return;
    const exactBay = orderedCells.find((c) => c.code === q);
    if (exactBay) {
      navigate(`/map/bay/${exactBay.code}`);
      return;
    }
    const matches = orderedCells.filter(isCellMatching);
    if (matches.length === 1) {
      navigate(`/map/bay/${matches[0].code}`);
    }
  };

  const handleSelectCell = (code: string) => {
    navigate(`/map/bay/${code}`);
  };

  const handleOpenLoad = (bayCode?: string) => {
    setLoadInitialBay(bayCode || freeLocations[0] || "");
    setLoadModalOpen(true);
  };

  const handleLoadSuccess = (
    snapshot: WarehouseState,
    info: { palletNumber: string; location: string; timestamp: string }
  ) => {
    applySnapshot(snapshot);
    setReceipt({ action: "LOAD", ...info });
    navigate(`/map/bay/${info.location}`);
  };

  const handleUnloadSuccess = (
    snapshot: WarehouseState,
    info: { palletNumber: string; location: string; timestamp: string }
  ) => {
    applySnapshot(snapshot);
    setReceipt({ action: "UNLOAD", ...info });
  };

  if (loading && !state) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="h-6 w-48 bg-slate-200 rounded animate-pulse mb-4" />
          <div className="grid grid-cols-5 gap-2.5">
            {Array.from({ length: 25 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 h-80 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {receipt && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm">
          <div className="flex items-start sm:items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
            <div className="space-y-1">
              <div>
                <span className="font-semibold">
                  {receipt.action === "LOAD" ? "Loaded" : "Unloaded"} pallet{" "}
                  <Link
                    to={`/pallets/${encodeURIComponent(receipt.palletNumber)}`}
                    className="font-mono underline hover:text-emerald-700"
                  >
                    {receipt.palletNumber}
                  </Link>
                </span>{" "}
                {receipt.action === "LOAD" ? (
                  <span>
                    via <span className="font-mono font-semibold">A1 → {receipt.location}</span>
                  </span>
                ) : (
                  <span>
                    from <span className="font-mono font-semibold">{receipt.location} → A1 Exit</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-emerald-800 tabular-nums">
                <span>
                  {receipt.action === "LOAD" ? "Loaded At:" : "Unloaded At:"}{" "}
                  {formatLocalDateTime(receipt.timestamp)} ({formatUtcDateTime(receipt.timestamp)})
                </span>
                {receipt.action === "LOAD" ? (
                  <Link
                    to={`/map/bay/${receipt.location}`}
                    className="font-sans font-semibold underline hover:text-emerald-950"
                  >
                    Inspect Bay {receipt.location}
                  </Link>
                ) : (
                  <>
                    <Link
                      to={`/pallets/${encodeURIComponent(receipt.palletNumber)}`}
                      className="font-sans font-semibold underline hover:text-emerald-950"
                    >
                      Inspect Pallet
                    </Link>
                    <Link
                      to="/history"
                      className="font-sans font-semibold underline hover:text-emerald-950"
                    >
                      View History
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReceipt(null)}
            className="text-xs font-medium text-emerald-800 hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <span>{error}</span>
          <button
            type="button"
            onClick={refreshNow}
            className="inline-flex items-center gap-1.5 text-xs font-semibold underline"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 5x5 Warehouse Grid */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h1 className="text-lg font-bold text-slate-900">5×5 Warehouse Floor</h1>
              <p className="text-xs text-slate-500">
                24 storage bays (A2–E5) + A1 transfer point
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {state && (
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
                    {state.summary.occupied_count} Occupied
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                    {state.summary.free_count} Free
                  </span>
                </div>
              )}

              {canMutate && (
                <button
                  type="button"
                  onClick={() => handleOpenLoad()}
                  disabled={freeLocations.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 min-h-[40px]"
                >
                  <PackagePlus className="w-4 h-4" />
                  Load Pallet
                </button>
              )}
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {(["ALL", "OCCUPIED", "FREE", "TRANSFER"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors ${
                    statusFilter === f
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {f === "ALL" ? "All" : f === "OCCUPIED" ? "Occupied" : f === "FREE" ? "Free" : "Transfer"}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={floorQuery}
                onChange={(e) => setFloorQuery(e.target.value)}
                onKeyDown={handleFloorSearchKeyDown}
                placeholder="Jump bay (B3) or search pallet..."
                aria-label="Search bays or jump to bay code"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="mb-3 pb-2.5 border-b border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-100 border border-sky-400 shrink-0" />
              <span>⇄ A1 Transfer Point</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-100 border border-dashed border-emerald-400 shrink-0" />
              <span>✓ Free Bay</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-rose-100 border border-rose-400 shrink-0" />
              <span>■ Occupied Bay</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-white border border-slate-300 ring-2 ring-slate-900 ring-offset-1 shrink-0" />
              <span>Selected Bay</span>
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {orderedCells.map((cell) => (
              <GridCellTile
                key={cell.code}
                cell={cell}
                selected={selectedCode === cell.code}
                dimmed={hasActiveFilter && !isCellMatching(cell)}
                onSelect={handleSelectCell}
              />
            ))}
          </div>
        </section>

        {/* Right: Bay & Pallet Inspector */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          {!selectedCell ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-sm font-semibold text-slate-900">Select a Bay</p>
              <p className="text-xs text-slate-500">
                Click any cell (<span className="font-mono">A1–E5</span>) on the grid to inspect
                its state, pallet metadata, or perform Load/Unload operations.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-mono uppercase text-slate-500">Bay Inspector</div>
                  <h2 className="text-xl font-bold font-mono text-slate-900">{selectedCell.code}</h2>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold ${
                    selectedCell.state === "TRANSFER"
                      ? "bg-sky-100 text-sky-900"
                      : selectedCell.state === "OCCUPIED"
                      ? "bg-rose-100 text-rose-900"
                      : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {selectedCell.state}
                </span>
              </div>

              {selectedCell.is_transfer_point && (
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <ArrowLeftRight className="w-4 h-4" />
                    Transient Transfer Point
                  </div>
                  <p className="leading-relaxed">
                    Bay <span className="font-mono font-semibold">A1</span> is the sole entry/exit
                    portal. It never holds stored inventory.
                  </p>
                </div>
              )}

              {selectedCell.state === "FREE" && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600">
                    This storage bay is currently <span className="font-semibold">FREE</span> and
                    ready to receive a pallet via <span className="font-mono">A1</span>.
                  </p>
                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => handleOpenLoad(selectedCell.code)}
                      className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 min-h-[44px] flex items-center justify-center gap-2"
                    >
                      <PackagePlus className="w-4 h-4" />
                      Load Pallet into {selectedCell.code}
                    </button>
                  )}
                </div>
              )}

              {selectedCell.state === "OCCUPIED" && selectedCell.pallet && (
                <div className="space-y-4">
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pallet Number</span>
                      <Link
                        to={`/pallets/${encodeURIComponent(selectedCell.pallet.pallet_number)}`}
                        className="font-mono text-base font-extrabold text-slate-950 hover:underline inline-flex items-center gap-1"
                      >
                        {selectedCell.pallet.pallet_number}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Barcode</span>
                      <span className="font-mono text-sm font-bold text-slate-900">{selectedCell.pallet.barcode}</span>
                    </div>
                    <div className="flex justify-between items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 shrink-0">Item</span>
                      <span className="font-bold text-slate-950 text-right">
                        {selectedCell.pallet.item_name}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Quantity</span>
                      <span className="font-mono text-base font-extrabold text-slate-950 tabular-nums">
                        {selectedCell.pallet.quantity}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Loaded By</span>
                      <span className="font-mono text-sm font-bold text-slate-900">{selectedCell.pallet.loaded_by}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wide">
                          <Clock className="w-3.5 h-3.5" /> Loaded At
                        </span>
                        <span className="font-mono font-bold tabular-nums text-slate-900">
                          {formatLocalDateTime(selectedCell.pallet.loaded_at)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span className="font-semibold uppercase tracking-wide">UTC</span>
                        <span className="font-mono font-semibold tabular-nums text-slate-700">
                          {formatUtcDateTime(selectedCell.pallet.loaded_at)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-slate-500">
                        <span className="font-semibold uppercase tracking-wide">Dwell Age</span>
                        <span className="font-mono text-sm tabular-nums font-extrabold text-slate-950">
                          {formatDwellAge(selectedCell.pallet.loaded_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {canMutate && (
                    <button
                      type="button"
                      onClick={() => setUnloadModalOpen(true)}
                      className="w-full py-2.5 px-4 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 min-h-[44px] flex items-center justify-center gap-2"
                    >
                      <PackageMinus className="w-4 h-4" />
                      Unload Pallet via A1
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      <LoadPalletModal
        open={loadModalOpen}
        initialLocation={loadInitialBay}
        freeLocations={freeLocations}
        onClose={() => setLoadModalOpen(false)}
        onSuccess={handleLoadSuccess}
      />

      <UnloadConfirmModal
        open={unloadModalOpen}
        cell={selectedCell}
        onClose={() => setUnloadModalOpen(false)}
        onSuccess={handleUnloadSuccess}
      />
    </div>
  );
};
