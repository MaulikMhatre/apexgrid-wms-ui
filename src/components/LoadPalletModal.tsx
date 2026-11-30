import React, { useState, useEffect } from "react";
import { X, PackagePlus, AlertCircle } from "lucide-react";
import { apiFetch, ApiException } from "../lib/api";
import { WarehouseState } from "../types/wms";

interface LoadPalletModalProps {
  open: boolean;
  initialLocation: string;
  freeLocations: string[];
  onClose: () => void;
  onSuccess: (snapshot: WarehouseState, receipt: { palletNumber: string; location: string; timestamp: string }) => void;
}

export const LoadPalletModal: React.FC<LoadPalletModalProps> = ({
  open,
  initialLocation,
  freeLocations,
  onClose,
  onSuccess,
}) => {
  const [palletNumber, setPalletNumber] = useState("");
  const [barcode, setBarcode] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [destination, setDestination] = useState(initialLocation || "");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (open) {
      setDestination(initialLocation || freeLocations[0] || "");
      setErrorMsg(null);
      setFieldErrors({});
    }
  }, [open, initialLocation, freeLocations]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});

    const idempotencyKey =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `load-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    try {
      const snapshot = await apiFetch<WarehouseState>("/api/v1/warehouse/load/", {
        method: "POST",
        headers: {
          "X-Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          pallet_number: palletNumber.trim().toUpperCase(),
          barcode: barcode.trim(),
          item_name: itemName.trim(),
          quantity: Number(quantity),
          destination_location: destination.trim().toUpperCase(),
        }),
      });
      onSuccess(snapshot, {
        palletNumber: palletNumber.trim().toUpperCase(),
        location: destination.trim().toUpperCase(),
        timestamp: snapshot.server_time || new Date().toISOString(),
      });
      setPalletNumber("");
      setBarcode("");
      setItemName("");
      setQuantity("1");
      onClose();
    } catch (err) {
      if (err instanceof ApiException) {
        setErrorMsg(err.envelope.message);
        setFieldErrors(err.envelope.field_errors || {});
      } else {
        setErrorMsg("Failed to load pallet. Please try again.");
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
            <PackagePlus className="w-5 h-5 text-emerald-600" />
            <h3 className="font-semibold text-slate-900">Load Pallet via A1 Transfer</h3>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Pallet Number *
            </label>
            <input
              type="text"
              required
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              placeholder="e.g. PLT-2026-001"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            {fieldErrors.pallet_number && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.pallet_number[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              SKU / Barcode *
            </label>
            <input
              type="text"
              required
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="e.g. 8901234567890"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            {fieldErrors.barcode && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.barcode[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Item / Product Name *
            </label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Hydraulic Valve Assembly"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            {fieldErrors.item_name && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.item_name[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                required
                min={1}
                max={1000000}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.quantity && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.quantity[0]}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Destination Bay *
                </label>
                {freeLocations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDestination(freeLocations[0])}
                    className="text-[11px] font-mono font-semibold text-emerald-700 hover:text-emerald-900 underline"
                  >
                    Pick First Free ({freeLocations[0]})
                  </button>
                )}
              </div>
              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {freeLocations.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
              {fieldErrors.destination_location && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.destination_location[0]}</p>
              )}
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
              type="submit"
              disabled={submitting || freeLocations.length === 0}
              className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 min-h-[44px] flex items-center gap-2"
            >
              {submitting && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {submitting ? "Loading..." : "Confirm Load"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
