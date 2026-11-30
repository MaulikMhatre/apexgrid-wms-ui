# ApexGrid Logistics — Automated WMS Frontend (`wms-ui`)

A **React 18 + TypeScript + Tailwind CSS** single-page application for the **5×5 Automated Warehouse Management System (WMS)**. It provides real-time warehouse floor visualization, ACID-backed Load/Unload workflows, strict client-side RBAC, pallet chain-of-custody tracking, shuttle telemetry, and 7-day occupancy analytics.

---

## 1. Architecture & Real-Time Sync Diagram

The frontend uses a **hybrid WebSocket + visibility-aware 4-second polling** architecture hydrated from `GET /api/v1/warehouse/state/` and protected by a single-flight JWT refresh interceptor.

```mermaid
flowchart TD
    Router["React Router v6 (App.tsx)"] --> Public["Public Routes: /, /login, /register"]
    Router --> Guard["ProtectedRoute + RoleGate"]

    Guard --> Shell["AppShell (Header Heartbeat + Role Nav)"]
    Shell --> Map["/map & /map/bay/:locationCode (GridCellTile + Inspector)"]
    Shell --> Lazy["Lazy Routes: /auditor, /history, /shuttle, /users, /pallets/:palletNumber"]

    AuthCtx["AuthContext (JWT + /auth/me/)"] -->|Single-Flight Refresh| API["apiFetch (src/lib/api.ts)"]
    WSCtx["WarehouseContext (src/context/WarehouseContext.tsx)"] -->|GET /warehouse/state/| API
    WSCtx -->|ws/warehouse/?token=jwt| WS["Django Channels WebSocket"]
    WSCtx -->|Fallback every 4s when visible| API
```

---

## 2. Project Structure

```text
frontend/
├── index.html
├── package.json              # Scripts: dev, start (HOST/PORT), build (tsc && vite build)
├── tsconfig.json
├── vite.config.ts            # Env prefix: VITE_, REACT_APP_, API_
├── tailwind.config.js
├── .env.example              # VITE_API_BASE_URL placeholder
└── src/
    ├── main.tsx
    ├── App.tsx               # Route table + React.lazy code splitting
    ├── index.css             # Tailwind base styles
    ├── types/
    │   └── wms.ts            # TypeScript interfaces for Grid, Pallet, Shuttle, Dashboard, Errors
    ├── lib/
    │   ├── api.ts            # Base URL resolution, JWT storage, single-flight refresh, error parsing
    │   └── time.ts           # Local/UTC formatters & dwell duration calculator
    ├── context/
    │   ├── AuthContext.tsx   # Login, logout, /auth/me/ hydration, session-expired handling
    │   └── WarehouseContext.tsx # Hybrid WebSocket + 4s polling store with revision deduplication
    ├── components/
    │   ├── AppShell.tsx      # Sticky header, LIVE/POLLING heartbeat, role-filtered nav, mobile drawer
    │   ├── ErrorBoundary.tsx # Root React ErrorBoundary for graceful crash recovery
    │   ├── RouteGuards.tsx   # ProtectedRoute & RoleGate (403 recovery)
    │   ├── GridCellTile.tsx  # React.memo 5x5 cell tile (color + icon + text badge)
    │   ├── LoadPalletModal.tsx # 5-field Load form + X-Idempotency-Key + field_errors mapping
    │   └── UnloadConfirmModal.tsx # Unload confirmation with dwell age
    └── pages/
        ├── LandingPage.tsx   # / — Public ApexGrid overview
        ├── LoginPage.tsx     # /login — Operator sign-in with show/hide password
        ├── RegisterPage.tsx  # /register — Pending account registration + Admin /users shortcut
        ├── MapPage.tsx       # /map & /map/bay/:locationCode — 5x5 floor + Bay Inspector
        ├── PalletDetailPage.tsx # /pallets/:palletNumber — Fetches /api/v1/pallets/:palletNumber/
        ├── HistoryPage.tsx   # /history — Paginated /api/v1/warehouse/movements/ audit ledger
        ├── ShuttlePage.tsx   # /shuttle — Shuttle SH-01 telemetry & battery bar
        ├── AuditorPage.tsx   # /auditor — 7-day occupancy chart & searchable inventory
        ├── UsersPage.tsx     # /users — Admin user & RBAC management (Assign Role, Activate, Revoke)
        └── NotFoundPage.tsx  # * — 404 recovery
```

---

## 3. Complete Route & RBAC Matrix

| Route | Access | Description |
| :--- | :--- | :--- |
| `/` | Public | ApexGrid Logistics landing page & system highlights |
| `/login` | Public | Operator sign-in (`POST /api/v1/auth/login/`); redirects to `/map` if authenticated |
| `/register` | Public | Self-registration (`POST /api/v1/auth/register/`), creates `PENDING` inactive account |
| `/map` | Authenticated | Live 5×5 warehouse floor (`A1–E5`) + Load/Unload triggers (`ADMIN`/`TECHNICIAN`) |
| `/map/bay/:locationCode` | Authenticated | Deep-linked Bay & Pallet Inspector drawer |
| `/pallets/:palletNumber` | Authenticated | Dedicated pallet chain-of-custody, timestamps, and dwell duration |
| `/shuttle` | Authenticated | Shuttle `SH-01` status, battery level, and last DB sync timestamp |
| `/history` | `ADMIN`, `AUDITOR`, `TECHNICIAN` | Filterable, searchable `LOAD` & `UNLOAD` movement ledger |
| `/auditor` | `ADMIN`, `AUDITOR` | KPI cards, 7-day occupancy vs. free capacity chart, and active inventory table |
| `/users` | `ADMIN` only | Create users, assign/change roles, reset passwords, revoke access |
| `*` | Public | 404 recovery page |

---

## 4. Key Implementation Snippets

### 4.1 Single-Flight JWT Refresh & Standardized Error Parsing (`src/lib/api.ts`)
Concurrent `401` responses share a single `refreshPromise` so multiple simultaneous requests never race or fire duplicate refresh calls:

```ts
let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/refresh/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });
        if (!res.ok) {
          clearTokens();
          sessionExpiredHandler?.();
          return null;
        }
        const data = await res.json();
        if (data.access) {
          setTokens(data.access);
          return data.access as string;
        }
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}
```

### 4.2 Hybrid WebSocket + 4s Visibility-Aware Polling (`src/context/WarehouseContext.tsx`)
Incoming `warehouse.updated` events are deduplicated against `revisionRef` and trigger an immediate state refresh; if the socket drops, the client falls back to polling every 4 seconds while the tab is visible:

```ts
ws.onmessage = (event) => {
  const payload = JSON.parse(event.data);
  if (payload.type === "warehouse.updated") {
    const incomingRev = Number(payload.revision ?? 0);
    if (incomingRev > revisionRef.current) {
      refreshNow();
    }
  }
};
```

### 4.3 Memoized Accessible Grid Tile (`src/components/GridCellTile.tsx`)
Each cell pairs semantic color with an icon and explicit text badge (`⇄ TRANSFER`, `✓ FREE`, `■ OCCUPIED`) and is wrapped in `React.memo` to prevent unnecessary grid re-renders.

---

## 5. Setup, Build & Running (Inside `frontend/`)

### Prerequisites
- **Node.js:** `>= 18.x`
- **npm:** `>= 9.x`

### Commands
```bash
cd frontend
npm install
npm start
```

The dev server honors `HOST` (default `127.0.0.1`) and `PORT` (default `3000`).

### Type-Check & Production Build
```bash
npx tsc --noEmit
npm run build
```

### Environment Variables
Copy `.env.example` to `.env` if you need to override the backend URL:
```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```
The client resolves `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, or `API_BASE_URL` and derives `ws://` / `wss://` automatically.

### Demo Usernames
- **Admin:** `demo_admin`
- **Technician:** `demo_technician`
- **Auditor:** `demo_auditor`

*(Passwords are configured via `EVAL_*_PASSWORD` environment variables during backend `seed_demo`.)*

---

## 6. Related Documentation
- [End-to-End System Design](./warehouse_management_system_end_to_end_system_design.md)
- [In-Depth Frontend Design](./frontend_system_design_in_depth_backend_connected.md)

## End-to-End Testing (Playwright)

1. Ensure both backend (`127.0.0.1:8000`) and frontend (`127.0.0.1:3000` or `UI_BASE_URL`) are running.
2. Set the evaluation environment variables (`EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD`, `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD`, `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD`, `UI_BASE_URL`, `API_BASE_URL`).
3. Run:
   ```bash
   PLAYWRIGHT_JSON_OUTPUT_FILE=playwright-report.json npm test
   ```
   (Requires Chromium installed via `npx playwright install chromium`.)
