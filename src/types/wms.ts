export type UserRole = "ADMIN" | "AUDITOR" | "TECHNICIAN";

export interface User {
  id: number;
  username: string;
  role: UserRole;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PalletSummary {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  loaded_at: string;
  loaded_by: string;
}

export type CellState = "TRANSFER" | "FREE" | "OCCUPIED";

export interface LocationCell {
  code: string;
  row: number;
  col: string;
  is_transfer_point: boolean;
  state: CellState;
  version: number;
  pallet: PalletSummary | null;
}

export interface ShuttleStatus {
  identifier: string;
  status: "IDLE" | "ACTIVE" | "CHARGING" | "MAINTENANCE";
  battery_pct: number;
  last_location_code: string;
  updated_at: string;
}

export interface WarehouseState {
  revision: number;
  server_time: string;
  summary: {
    total_capacity: number;
    occupied_count: number;
    free_count: number;
  };
  shuttle: ShuttleStatus | null;
  locations: LocationCell[];
}

export interface DailyOccupancyPoint {
  date: string;
  occupied_count: number;
  free_count: number;
  utilization_pct: number;
}

export interface ActivePalletItem {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string | null;
  loaded_at: string;
  loaded_by: string;
}

export interface MovementEvent {
  id: number;
  action: "LOAD" | "UNLOAD";
  pallet_number: string;
  item_name: string;
  quantity: number;
  location_code: string;
  actor: string;
  occurred_at: string;
}

export interface AuditorDashboardData {
  occupied_count: number;
  free_count: number;
  total_capacity: number;
  history_7_days: DailyOccupancyPoint[];
  active_pallets: ActivePalletItem[];
  recent_movements: MovementEvent[];
}

export interface ApiErrorEnvelope {
  code: string;
  message: string;
  field_errors?: Record<string, string[]>;
}
