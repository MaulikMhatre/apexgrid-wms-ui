# ApexGrid Logistics — Automated 5×5 WMS Frontend

React + TypeScript + Tailwind CSS operations interface for **ApexGrid Logistics**, a deterministic `5×5` automated Warehouse Management System (`A1–E5`) with real-time WebSocket synchronization, 4-second polling fallback, and role-based access control (`ADMIN`, `AUDITOR`, `TECHNICIAN`).

- **Backend Repository:** [https://github.com/MaulikMhatre/apexgrid-wms-api](https://github.com/MaulikMhatre/apexgrid-wms-api)

---

## System Overview

- **Grid Topology:** `25` bays (`A1–E5`), where **`A1`** is the sole transient entry/exit transfer point (never holds inventory) and **`A2–E5`** are `24` physical storage bays.
- **Single Shuttle (`SH-01`):** Database-persisted shuttle state (`/shuttle`) with battery percentage, status, and last serviced bay.
- **Role-Based Access Control (RBAC):**
  - `ADMIN`: Full access (`/map`, `/shuttle`, `/history`, `/auditor`, `/users`).
  - `TECHNICIAN`: Floor operations & audit (`/map` Load/Unload, `/shuttle`, `/history`).
  - `AUDITOR`: Read-only floor, shuttle, ledger, and analytics (`/map`, `/shuttle`, `/history`, `/auditor`).
- **Live Sync:** WebSocket (`/ws/warehouse/`) with automatic 4-second visibility-aware polling fallback and revision deduplication.

---

## Architecture & Flow Diagrams

### 1. System & Real-Time Sync Architecture

```mermaid
flowchart LR
  UI["React + TypeScript UI<br/>(Vite / Tailwind)"] -->|REST + JWT + X-Idempotency-Key| API["Django + DRF API<br/>(127.0.0.1:8000)"]
  UI <-->|WebSocket /ws/warehouse/<br/>+ 4s Polling Fallback| WS["Django Channels<br/>ASGI"]
  API --> DB[("SQLite / PostgreSQL<br/>ACID Transactions")]
  WS --> DB
```

### 2. Pallet `LOAD` / `UNLOAD` via `A1` & Role Boundaries

```mermaid
flowchart TD
  Start["Operator Sign In (/login)"] --> Role{"User Role"}
  Role -->|ADMIN / TECHNICIAN| Mutate["Load / Unload via A1"]
  Role -->|AUDITOR| ReadOnly["Read-Only Floor & /auditor"]
  Mutate --> Load["POST /api/v1/warehouse/load/<br/>A1 -> Free Bay (A2-E5)"]
  Mutate --> Unload["POST /api/v1/warehouse/unload/<br/>Occupied Bay -> A1 Exit"]
  Load --> Ledger["Immutable PalletMovement Ledger (/history)"]
  Unload --> Ledger
```

---

## Routes

| Route | Description | Allowed Roles |
| --- | --- | --- |
| `/` | Landing page | Public |
| `/login` | Operator sign-in | Public |
| `/register` | Request access (creates pending account) | Public |
| `/map` | `5×5` warehouse floor grid, search/filter, bay jump | `ADMIN`, `AUDITOR`, `TECHNICIAN` |
| `/map/bay/:locationCode` | Deep-link to Bay Inspector | `ADMIN`, `AUDITOR`, `TECHNICIAN` |
| `/pallets/:palletNumber` | Pallet lifecycle & chain-of-custody | `ADMIN`, `AUDITOR`, `TECHNICIAN` |
| `/shuttle` | Shuttle `SH-01` DB telemetry | `ADMIN`, `AUDITOR`, `TECHNICIAN` |
| `/history` | Paginated movement ledger + CSV export | `ADMIN`, `AUDITOR`, `TECHNICIAN` |
| `/auditor` | Read-only KPIs, 7-day chart & CSV export | `ADMIN`, `AUDITOR` |
| `/users` | User & role administration | `ADMIN` |

**Demo Usernames:** `demo_admin`, `demo_auditor`, `demo_technician` (configure passwords via environment variables or local seed).

---

## Setup, Run & Build

```bash
cd frontend
npm install
npm start
```

### Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` / `API_BASE_URL` | `http://127.0.0.1:8000` | Backend API base URL |
| `UI_BASE_URL` / `BASE_URL` | `http://127.0.0.1:3000` | Frontend URL for Playwright |
| `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD` | — | Admin credentials for E2E tests |
| `EVAL_AUDITOR_USERNAME` / `EVAL_AUDITOR_PASSWORD` | — | Auditor credentials for E2E tests |
| `EVAL_TECHNICIAN_USERNAME` / `EVAL_TECHNICIAN_PASSWORD` | — | Technician credentials for E2E tests |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | — | Path for full Playwright JSON report |

### TypeScript & Production Build

```bash
npx tsc --noEmit
npm run build
```

---

## End-to-End Testing (Playwright)

Ensure both backend (`127.0.0.1:8000`) and frontend (`127.0.0.1:3000`) are running, set the `EVAL_*` environment variables, and run:

```bash
PLAYWRIGHT_JSON_OUTPUT_FILE=playwright-report.json npm test
```

*(Requires Chromium installed via `npx playwright install chromium`.)*

---

## Documentation Links

- **System Design:** [DESIGN.md](./DESIGN.md)
- **AI Usage Disclosure:** [AI_USAGE.md](./AI_USAGE.md)
- **Backend API Setup:** [https://github.com/MaulikMhatre/apexgrid-wms-api](https://github.com/MaulikMhatre/apexgrid-wms-api)
