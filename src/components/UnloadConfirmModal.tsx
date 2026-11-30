import React, { useState } from "react";
import { X, PackageMinus, AlertCircle } from "lucide-react";
import { apiFetch, ApiException } from "../lib/api";
import { LocationCell, WarehouseState } from "../types/wms";
import { formatDwellAge, formatLocalDateTime } from "../lib/time";

interface UnloadConfirmModalProps {
  open: boolean;
  cell: LocationCell | null;
  onClose: () => void;
  onSuccess: (snapshot: WarehouseState, receipt: { palletNumber: string; location: string; timestamp: string }) => void;
}

export const UnloadConfirmModal: React.FC<UnloadConfirmModalProps> = ({
  open,
  cell,
  onClose,
  onSuccess,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open || !cell || !cell.pallet) return null;

  const handleUnload = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const snapshot = await apiFetch<WarehouseState>("/api/v1/warehouse/unload/", {
        method: "POST",
        body: JSON.stringify({ location_code: cell.code }),
      });
      onSuccess(snapshot, {
        palletNumber: cell.pallet!.pallet_number,
        location: cell.code,
        timestamp: snapshot.server_time || new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiException) {
        setErrorMsg(err.envelope.message);
      } else {
        setErrorMsg("Failed to unload pallet.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <PackageMinus className="w-5 h-5 text-rose-600" />
            <h3 className="font-semibold text-slate-900">Unload Pallet via A1 Exit</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 min-w-[36px] min-h-[36px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <p className="text-sm text-slate-600">
            Confirm unloading pallet <span className="font-mono font-semibold text-slate-900">{cell.pallet.pallet_number}</span> from bay{" "}
            <span className="font-mono font-semibold text-slate-900">{cell.code}</span> through transfer point <span className="font-mono font-semibold">A1</span>.
          </p>

          <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Item</span>
              <span className="font-medium text-slate-900">{cell.pallet.item_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Quantity</span>
              <span className="font-mono font-semibold text-slate-900">{cell.pallet.quantity}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Loaded At</span>
              <span className="font-mono tabular-nums text-slate-700">{formatLocalDateTime(cell.pallet.loaded_at)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Dwell Age</span>
              <span className="font-mono tabular-nums text-slate-700">{formatDwellAge(cell.pallet.loaded_at)}</span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUnload}
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 disabled:opacity-50 min-h-[44px] flex items-center gap-2"
            >
              {submitting && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {submitting ? "Unloading..." : "Confirm Unload"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
