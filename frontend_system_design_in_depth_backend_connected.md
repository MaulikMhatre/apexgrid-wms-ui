# Frontend System Design & Backend Integration (`wms-ui`)

**Brand Identity:** ApexGrid Logistics — Automated Micro-Fulfillment & Cadastral Bay Operations  
**Backend Integration Target:** `wms-api` (Django + DRF + Django Channels ASGI)  
**Target Stack:** React 18 + TypeScript + React Router v6 + Tailwind CSS + UI Component Primitives (Radix / shadcn-style accessible components) + Recharts (or lightweight SVG chart)

---

## 1. Architectural Vision & Backend Alignment

`wms-ui` is a responsive, state-transparent React + TypeScript single-page application that connects directly to the `wms-api` REST (`/api/v1/*`) and WebSocket (`/ws/warehouse/`) endpoints.

### Core Design Pillars
1. **URL-Driven Spatial & Asset Inspection:** Every bay (`/map/bay/:locationCode`) and pallet (`/pallets/:palletNumber`) has a canonical, shareable route so page reloads, deep links, and browser navigation preserve exact inspection state.
2. **End-to-End Timestamp Transparency:** Every load, unload, shuttle update, and live state sync displays exact timestamps (both local operator time and UTC ISO timestamps, plus relative age) alongside the backend's monotonic `revision` number.
3. **Hybrid Real-Time Sync (`< 5s` SLA):** Connects to `ws://<api>/ws/warehouse/?token=<access_token>` for sub-second push updates on `warehouse.updated` events, paired with a visibility-aware **3-second HTTP polling fallback** (`GET /api/v1/warehouse/snapshot/` or `/api/v1/warehouse/state/`).
4. **Defense-in-Depth RBAC:** Mirrors the backend's `ADMIN`, `TECHNICIAN`, and `AUDITOR` permissions in route guards and UI controls while gracefully handling `401`/`403`/`409` standardized error envelopes (`{"error": {"code", "message", "field_errors"}}`).
5. **Accessible, Mobile-First Industrial Ergonomics:** Works cleanly on both `360px` mobile viewports and wide desktop monitors, never communicating bay status by color alone.

---

## 2. Backend Contract Mapping (`wms-api` ↔ `wms-ui`)

### 2.1 Environment & Base URL Resolution
The frontend resolves API and WebSocket URLs deterministically across local development, evaluation harnesses, and hosted deployments:

```ts
const rawApiBase =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  "http://127.0.0.1:8000";

export const API_BASE_URL = rawApiBase.replace(/\/+$/, "");
export const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws");
```

### 2.2 Connected REST Endpoints
| Frontend Feature / Action | Backend Method & Path | Auth Header / Payload | UI State Effect |
| :--- | :--- | :--- | :--- |
| **Sign In** | `POST /api/v1/auth/login/` | `{ username, password }` | Stores `access` & `refresh` JWTs + `user` (`id`, `username`, `role`); redirects to `/map`. |
| **Token Refresh** | `POST /api/v1/auth/refresh/` | `{ refresh }` | Transparently refreshes expired `access` token on `401` before retrying once. |
| **Session Bootstrap** | `GET /api/v1/auth/me/` | `Bearer <access>` | Hydrates user role (`ADMIN` \| `AUDITOR` \| `TECHNICIAN`) on hard reload. |
| **Warehouse Composite Snapshot** | `GET /api/v1/warehouse/state/` | `Bearer <access>` | Hydrates all 25 bays (`A1`–`E5`), active pallets, shuttle summary, counts, `revision`, and `server_time`. |
| **Load Pallet (`A1` → Bay)** | `POST /api/v1/warehouse/load/` | `Bearer <access>`, `X-Idempotency-Key: <uuid>`, `{ pallet_number, barcode, item_name, quantity, destination_location }` | Updates grid immediately, displays **Transfer Receipt Banner** with `loaded_at` timestamp. |
| **Unload Pallet (Bay → `A1`)** | `POST /api/v1/warehouse/unload/` | `Bearer <access>`, `{ location_code }` | Clears bay to `FREE`, displays **Exit Receipt Banner** with `unloaded_at` timestamp. |
| **Shuttle Telemetry** | `GET /api/v1/shuttle/` | `Bearer <access>` | Renders `identifier` (`SH-01`), `status`, `battery_pct`, `last_location_code`, `updated_at`. |
| **Auditor Dashboard & History** | `GET /api/v1/auditor/dashboard/` | `Bearer <access>` | Populates KPI counts, 7-day occupancy chart, active pallets table, and `recent_movements` ledger. |
| **Admin User Management** | `GET / POST /api/v1/admin/users/`, `PATCH / DELETE /api/v1/admin/users/{id}/`, `POST .../reset-password/` | `Bearer <access>` | Lists users, creates accounts, updates roles/`is_active`, resets passwords, revokes access. |

### 2.3 WebSocket Real-Time Event Loop
- **Connection URL:** `${WS_BASE_URL}/ws/warehouse/?token=${accessToken}`
- **Incoming Payload from `WarehouseConsumer`:**
  ```json
  {
    "type": "warehouse.updated",
    "event": "LOAD",
    "location_code": "B3",
    "revision": 19,
    "timestamp": "2026-11-28T13:20:05Z"
  }
  ```
- **Client Reconciliation Logic:**
  1. Compare incoming `event.revision` against `store.revision`. If `event.revision <= store.revision`, ignore duplicate frame.
  2. Trigger an immediate background fetch of `GET /api/v1/warehouse/state/` (and `/api/v1/auditor/dashboard/` if the user is currently viewing `/auditor` or `/history`).
  3. Update header sync indicator (`WS LIVE • Rev #19 • Synced 19:20:05`).
  4. If WebSocket closes (`code !== 1000`), automatically retry with exponential backoff (`1s → 2s → 4s → max 10s`) while activating a **3-second HTTP polling interval** so cross-session updates never exceed the 5-second SLA.

---

## 3. Complete Route Map & Page Specifications

| Route | Page Component | Allowed Roles | Purpose & Key Capabilities |
| :--- | :--- | :--- | :--- |
| `/` | `LandingPage` | Public | Enterprise landing page for **ApexGrid Logistics**: value proposition, interactive visual preview of the 5×5 automated grid architecture, system guarantees (ACID concurrency, RBAC, real-time telemetry), and CTAs to **Operator Sign In (`/login`)** or **Open Live Floor (`/map`)** if already authenticated. |
| `/login` | `LoginPage` | Public | Clean operator authentication form (`username`, `password`), inline error handling, and role-aware redirect after sign-in. |
| `/register` | `RegisterRequestPage` | Public / Admin | Self-service operator onboarding form (`username`, `password`, requested role) that submits a pending access request or creates an inactive account requiring Admin activation—preventing unauthorized privilege escalation. |
| `/map` | `WarehouseMapPage` | `ADMIN`, `TECHNICIAN`, `AUDITOR` | Primary operational workspace: 5×5 spatial floor grid (`A1`–`E5`), status legend, live occupancy counters (`Occupied / 24`, `Free / 24`), and quick **Load Pallet** button (Technicians/Admins). |
| `/map/bay/:locationCode` | `WarehouseMapPage` + `BayInspectorDrawer` | `ADMIN`, `TECHNICIAN`, `AUDITOR` | Deep-linked bay inspection (e.g. `/map/bay/B3`). Keeps the 5×5 floor visible while opening the bay inspector panel with cell metadata, stored pallet attributes, exact timestamps (`loaded_at`, `updated_at`), link to `/pallets/:palletNumber`, and **Load Here** / **Unload Pallet** actions. |
| `/pallets/:palletNumber` | `PalletDetailPage` | `ADMIN`, `TECHNICIAN`, `AUDITOR` | Dedicated chain-of-custody page for a specific box/pallet (e.g. `/pallets/PLT-1001`): pallet number, barcode, item/product name, quantity, current status (`STORED` at bay vs. `UNLOADED`), `loaded_at`, `unloaded_at`, calculated dwell time, operator attribution, and movement timeline. |
| `/history` | `MovementHistoryPage` | `AUDITOR`, `ADMIN` *(optional read-only for `TECHNICIAN`)* | Immutable **Movement Audit Ledger** fed by backend `recent_movements` / audit history: filterable by action (`ALL` \| `LOAD` \| `UNLOAD`), bay code (`A2–E5`), or pallet/barcode search, displaying exact local + UTC timestamps and actor usernames. |
| `/shuttle` | `ShuttleStatusPage` | `ADMIN`, `TECHNICIAN`, `AUDITOR` | Displays `SH-01` database telemetry: shuttle identifier, operational status badge (`IDLE`, `ACTIVE`, `CHARGING`, `MAINTENANCE`), visual battery gauge (`battery_pct`), last serviced location (`last_location_code`), and DB `updated_at` timestamp. |
| `/auditor` | `AuditorDashboardPage` | `AUDITOR`, `ADMIN` | Executive occupancy analytics: KPI cards (`Occupied`, `Free`, `Capacity %`), **7-Day Occupancy vs. Free Capacity Stacked Bar Chart** with explicit definition banner explaining `T-6..T-1` snapshots vs. live `T-0` state, plus searchable active inventory table. |
| `/users` | `UserAdminPage` | `ADMIN` Only | RBAC administration table: create operators, assign/switch roles (`ADMIN`, `AUDITOR`, `TECHNICIAN`), reset passwords via modal, and toggle active/revoked status (with UI safeguard disabling self-deactivation). |
| `*` | `NotFoundPage` | All | Clean 404 recovery page with quick return to `/map` or `/`. |

---

## 4. Role-Based Access Control (RBAC) Matrix

| UI Surface / Action | `ADMIN` | `TECHNICIAN` | `AUDITOR` | Unauthenticated |
| :--- | :---: | :---: | :---: | :---: |
| Landing Page (`/`) & Login (`/login`) | ✅ | ✅ | ✅ | ✅ |
| Warehouse Floor (`/map` & `/map/bay/:code`) | Full (Inspect + Mutate) | Full (Inspect + Mutate) | Read-Only (Inspect only) | Redirect → `/login` |
| **Load Pallet** Modal & **Unload** Trigger | Visible & Enabled | Visible & Enabled | Hidden (`403` if API called) | Hidden |
| Pallet Detail View (`/pallets/:palletNumber`) | View | View | View | Redirect → `/login` |
| Movement Audit History (`/history`) | View | Read-Only (or Hidden) | View | Redirect → `/login` |
| Shuttle Status (`/shuttle`) | View | View | View | Redirect → `/login` |
| Auditor Dashboard (`/auditor`) | View | Hidden (`403` if navigated) | View | Redirect → `/login` |
| User Administration (`/users`) | Full CRUD | Hidden (`403` if navigated) | Hidden (`403` if navigated) | Redirect → `/login` |

---

## 5. Timestamp Transparency & Receipt Architecture

To make warehouse operations completely auditable and transparent to operators and auditors:

1. **Dual-Format Timestamp Formatter (`formatTimestamp.ts`):**
   - Renders user-friendly local time alongside unambiguous UTC reference and relative duration:
     - Primary display: `Nov 28, 2026, 19:20:05` (local) • `13:50:05 UTC`
     - Secondary badge: `12m ago` (auto-updates cleanly without layout shift)
2. **Global Live Telemetry Bar (`SyncStatusHeader`):**
   - Displays connection mode (`WS LIVE` in emerald or `POLLING 3s` in amber), current backend state `revision` (`Rev #19`), and `Last Synced: 19:20:05`.
3. **Load Workflow Transparency (`LoadPalletModal` + `TransferReceiptToast`):**
   - Pre-submit: Shows `Route: A1 (Transfer Intake) → Destination Bay {code}` and `Operator: {username} ({role})`.
   - Post-submit: Displays an actionable **Load Receipt Card/Toast** with `pallet_number`, destination bay, exact `loaded_at` timestamp from the API response, and a direct link to `/pallets/:palletNumber`.
4. **Unload Workflow Transparency (`UnloadConfirmDialog` + `ExitReceiptToast`):**
   - Pre-submit: Displays the pallet's `loaded_at` timestamp and current dwell duration so the technician verifies the exact pallet before removal.
   - Post-submit: Confirms `Returned via A1 • Removed from active stock` with exact `unloaded_at` timestamp and link to `/history`.

---

## 6. Component Hierarchy & Responsive Layout

```text
src/
├── app/
│   ├── router.tsx                 # Route definitions with React.lazy code splitting
│   ├── AppShell.tsx               # Responsive sidebar/topbar + SyncStatusHeader + Toast viewport
│   ├── ProtectedRoute.tsx         # Auth + Role guard (redirects 401 -> /login, 403 -> /map)
│   └── ErrorBoundary.tsx          # Graceful crash recovery fallback
├── api/
│   ├── client.ts                  # Fetch wrapper with JWT attach, 401 refresh retry, error parser
│   ├── warehouseApi.ts            # state(), load(), unload(), shuttle(), dashboard()
│   ├── authApi.ts                 # login(), refresh(), me()
│   └── adminApi.ts                # users CRUD & password reset
├── store/
│   ├── AuthContext.tsx            # User session, JWT lifecycle, role helpers
│   └── WarehouseContext.tsx       # Composite state, revision tracking, WS + 3s poll sync
├── features/
│   ├── landing/
│   │   └── LandingPage.tsx        # ApexGrid Logistics hero, live architecture preview, CTAs
│   ├── auth/
│   │   ├── LoginPage.tsx
│   │   └── RegisterRequestPage.tsx
│   ├── warehouse/
│   │   ├── WarehouseMapPage.tsx   # Main split workspace (Grid + Inspector)
│   │   ├── WarehouseGrid.tsx      # 5x5 CSS Grid with A-E column & 1-5 row headers
│   │   ├── GridCellTile.tsx       # React.memo cell (A1 Transfer, Free Green, Occupied Red + text/icon)
│   │   ├── GridLegend.tsx         # Accessible legend (color + icon + text labels)
│   │   ├── BayInspectorDrawer.tsx # Parameterized /map/bay/:locationCode drawer/sheet
│   │   ├── LoadPalletModal.tsx    # 5-field validated dialog + X-Idempotency-Key
│   │   └── UnloadConfirmDialog.tsx
│   ├── pallets/
│   │   └── PalletDetailPage.tsx   # /pallets/:palletNumber chain-of-custody view
│   ├── history/
│   │   └── MovementHistoryPage.tsx # /history filterable LOAD/UNLOAD audit ledger
│   ├── shuttle/
│   │   └── ShuttleStatusPage.tsx  # /shuttle DB telemetry & battery gauge
│   ├── auditor/
│   │   ├── AuditorDashboardPage.tsx
│   │   ├── OccupancyKpiRow.tsx
│   │   └── SevenDayChart.tsx      # Stacked bar chart + daily snapshot definition notice
│   └── users/
│       ├── UserAdminPage.tsx
│       ├── CreateUserModal.tsx
│       └── ResetPasswordModal.tsx
└── utils/
    ├── formatTimestamp.ts         # Local + UTC + relative time helpers
    └── validation.ts              # Client-side rules mirroring DRF serializers
```

### Accessibility & Responsive Grid Rules
- **Non-Color State Signifiers:**
  - **`A1` Transfer Point:** Slate/indigo accent border + `⇄ A1 TRANSFER` badge + `"Entry / Exit Gate"` sublabel.
  - **Free Storage (`A2–E5`):** Emerald green tint + `✓ FREE` badge + dashed inner border (`+ Load` quick action on hover/tap for Technicians/Admins).
  - **Occupied Storage (`A2–E5`):** Rose/red tint + `■ OCCUPIED` badge + bold `pallet_number` + truncated `item_name`.
- **Desktop (`>= 1024px`):** 2-column workspace—5×5 grid on the left (62% width) + persistent `BayInspectorDrawer` on the right (38% width).
- **Mobile (`< 768px`):** Full-width 5×5 grid with minimum `48px × 48px` touch targets; selecting `/map/bay/:locationCode` opens a slide-up bottom sheet so the operator never loses spatial context.

---

## 7. Frontend Performance & Production Optimization

1. **Route-Level Code Splitting (`React.lazy` + `Suspense`):**
   - Eagerly bundle `LandingPage`, `LoginPage`, and `WarehouseMapPage` for instant initial paint.
   - Lazy-load `AuditorDashboardPage` (charting library), `MovementHistoryPage`, `PalletDetailPage`, `ShuttleStatusPage`, and `UserAdminPage`.
2. **Intent-Based Hover Prefetching:**
   - Hovering or focusing navigation tabs (`Auditor Dashboard`, `History`, `Shuttle`, `Users`) pre-triggers dynamic `import()` chunks so route transitions render with zero spinner delay.
3. **Layout-Matched Skeleton Screens (Zero Layout Shift):**
   - Initial load renders a 25-cell skeleton grid and KPI card placeholders rather than blank screens or jarring spinners. Background WebSocket/poll refreshes update cells in place without flashing skeletons.
4. **Granular Memoization (`React.memo`):**
   - Each `GridCellTile` is memoized on primitive cell props (`code`, `state`, `palletNumber`, `isSelected`, `version`), ensuring a single pallet load/unload only re-renders the affected bay tile and summary counters.
5. **Visibility-Aware Sync & Deduplication:**
   - Uses `document.visibilityState` to pause fallback polling when the browser tab is hidden and immediately triggers a single reconciliation snapshot when the user returns to the tab.
6. **Client-Side Idempotency Keys & Double-Submit Locks:**
   - Generates a fresh `crypto.randomUUID()` per `LoadPalletModal` open session and passes it in `X-Idempotency-Key`, while disabling submit buttons during in-flight promises—preventing accidental duplicate submissions on flaky mobile connections.