import React from "react";
import { ArrowLeftRight, CheckCircle2, Package } from "lucide-react";
import { LocationCell } from "../types/wms";

interface GridCellTileProps {
  cell: LocationCell;
  selected: boolean;
  dimmed?: boolean;
  onSelect: (code: string) => void;
}

export const GridCellTile: React.FC<GridCellTileProps> = React.memo(({ cell, selected, dimmed = false, onSelect }) => {
  const isTransfer = cell.state === "TRANSFER";
  const isOccupied = cell.state === "OCCUPIED";

  let containerClasses =
    "relative flex flex-col justify-between p-2 sm:p-2.5 rounded-xl border-2 text-left transition-all min-h-[72px] sm:min-h-[84px] lg:min-h-[86px] focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-1 ";

  if (isTransfer) {
    containerClasses +=
      "bg-sky-50 border-sky-400 text-sky-950 hover:bg-sky-100 ";
  } else if (isOccupied) {
    containerClasses +=
      "bg-rose-50 border-rose-400 text-rose-950 hover:bg-rose-100 ";
  } else {
    containerClasses +=
      "bg-emerald-50 border-emerald-400 border-dashed text-emerald-950 hover:bg-emerald-100 ";
  }

  if (selected) {
    containerClasses += "ring-2 ring-slate-900 ring-offset-2 shadow-md ";
  }

  if (dimmed) {
    containerClasses += "opacity-35 hover:opacity-80 ";
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(cell.code)}
      data-testid={`grid-cell-${cell.code}`}
      aria-label={`Bay ${cell.code}, status ${cell.state}${cell.pallet ? `, pallet ${cell.pallet.pallet_number}` : ""}`}
      className={containerClasses}
    >
      <div className="flex items-center justify-between w-full gap-1">
        <span className="font-mono font-extrabold text-base sm:text-lg tracking-tight">{cell.code}</span>
        {isTransfer && <ArrowLeftRight className="w-4 h-4 text-sky-700 shrink-0" />}
        {isOccupied && <Package className="w-4 h-4 text-rose-700 shrink-0" />}
        {!isTransfer && !isOccupied && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
      </div>

      <div className="mt-1.5">
        {isTransfer && (
          <span className="inline-block px-1.5 py-0.5 rounded bg-sky-200/80 text-sky-900 font-mono text-[10px] font-bold uppercase">
            ⇄ TRANSFER
          </span>
        )}
        {isOccupied && cell.pallet && (
          <div className="space-y-0.5">
            <span className="inline-block px-1.5 py-0.5 rounded bg-rose-200/80 text-rose-900 font-mono text-[10px] font-bold uppercase">
              ■ OCCUPIED
            </span>
            <div className="font-mono text-xs sm:text-sm font-extrabold tracking-tight truncate text-rose-950">
              {cell.pallet.pallet_number}
            </div>
          </div>
        )}
        {!isTransfer && !isOccupied && (
          <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-900 font-mono text-[10px] font-bold uppercase">
            ✓ FREE
          </span>
        )}
      </div>
    </button>
  );
});

GridCellTile.displayName = "GridCellTile";
