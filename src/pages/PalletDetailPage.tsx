import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Package, Clock, MapPin, History } from "lucide-react";
import { apiFetch, ApiException } from "../lib/api";
import { formatDwellAge, formatLocalDateTime, formatUtcDateTime } from "../lib/time";

interface PalletMovementItem {
  id: number;
  action: "LOAD" | "UNLOAD";
  location_code: string;
  actor: string;
  quantity_snapshot: number;
  occurred_at: string;
}

interface PalletDetailResponse {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  status: "STORED" | "UNLOADED";
  location_code: string | null;
  loaded_at: string;
  loaded_by: string;
  unloaded_at: string | null;
  unloaded_by: string | null;
  dwell_seconds: number;
  movements: PalletMovementItem[];
}

export const PalletDetailPage: React.FC = () => {
  const { palletNumber } = useParams<{ palletNumber: string }>();
  const decoded = palletNumber ? decodeURIComponent(palletNumber).toUpperCase() : "";

  const [pallet, setPallet] = useState<PalletDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!decoded) return;
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch<PalletDetailResponse>(`/api/v1/pallets/${encodeURIComponent(decoded)}/`)
      .then((data) => {
        if (active) setPallet(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiException ? err.envelope.message : "Pallet not found.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [decoded]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 h-64 animate-pulse" />
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <Link
        to="/map"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Warehouse Map
      </Link>

      {error || !pallet ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-6 text-sm text-rose-800">
          {error || `Pallet ${decoded} not found.`}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-mono uppercase text-slate-500">Pallet Chain of Custody</div>
                <h1 className="text-xl font-bold font-mono text-slate-900">{pallet.pallet_number}</h1>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full font-mono text-xs font-semibold ${
                pallet.status === "STORED"
                  ? "bg-rose-100 text-rose-900"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {pallet.status}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 mb-1">Current Bay</div>
              {pallet.location_code ? (
                <Link
                  to={`/map/bay/${pallet.location_code}`}
                  className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 hover:underline"
                >
                  <MapPin className="w-4 h-4 text-rose-600" />
                  {pallet.location_code}
                </Link>
              ) : (
                <span className="font-mono text-slate-600">Exited via A1</span>
              )}
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 mb-1">SKU / Barcode</div>
              <div className="font-mono font-semibold text-slate-900">{pallet.barcode}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 mb-1">Item Name</div>
              <div className="font-medium text-slate-900">{pallet.item_name}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 mb-1">Quantity</div>
              <div className="font-mono font-bold text-slate-900">{pallet.quantity}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 sm:col-span-2 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                Lifecycle Timestamps
              </div>
              <div className="font-mono text-xs text-slate-900">
                <strong>Loaded:</strong> {formatLocalDateTime(pallet.loaded_at)} (
                {formatUtcDateTime(pallet.loaded_at)}) by {pallet.loaded_by}
              </div>
              {pallet.unloaded_at && (
                <div className="font-mono text-xs text-slate-900">
                  <strong>Unloaded:</strong> {formatLocalDateTime(pallet.unloaded_at)} (
                  {formatUtcDateTime(pallet.unloaded_at)}) by {pallet.unloaded_by}
                </div>
              )}
              <div className="text-xs font-mono font-semibold text-emerald-700">
                Dwell Duration: {formatDwellAge(pallet.loaded_at)}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <History className="w-3.5 h-3.5" />
              Chronological Movements ({pallet.movements.length})
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {pallet.movements.map((m) => (
                <div key={m.id} className="px-4 py-2.5 flex items-center justify-between text-xs bg-white">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2 py-0.5 rounded font-mono font-semibold ${
                        m.action === "LOAD"
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {m.action}
                    </span>
                    <span className="font-mono font-semibold text-slate-900">{m.location_code}</span>
                    <span className="text-slate-500">by {m.actor}</span>
                  </div>
                  <span className="font-mono text-slate-600">{formatLocalDateTime(m.occurred_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PalletDetailPage;
