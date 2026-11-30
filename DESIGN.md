# System Design — ApexGrid Logistics Frontend

## 1. Tech Stack & Runtime Versions
- **Node.js:** `20.x+` (with `npm`)
- **UI Framework:** `React 18.3` + `TypeScript 5.x`
- **Bundler:** `Vite 5.4`
- **Styling:** `Tailwind CSS 3.x` + `Lucide React` icons
- **Routing:** `React Router v6` (code-split via `React.lazy`)
- **E2E Testing:** `@playwright/test` (Chromium)

---

## 2. File System Structure

```text
frontend/
├── public/
│   └── logo.png                  # Custom ApexGrid Logistics brand icon
├── src/
│   ├── components/
│   │   ├── AppShell.tsx          # Responsive navbar, mobile drawer, sync pill & error banner
│   │   ├── ErrorBoundary.tsx     # Root React error boundary
│   │   ├── GridCellTile.tsx      # Memoized 5x5 bay tile with non-color cues
│   │   ├── LoadPalletModal.tsx   # 5-field load form + Pick First Free + X-Idempotency-Key
│   │   ├── RouteGuards.tsx       # ProtectedRoute & RoleGate (403 — Access Restricted)
│   │   └── UnloadConfirmModal.tsx# Unload confirmation with Loaded At & dwell age
│   ├── context/
│   │   ├── AuthContext.tsx       # JWT auth state, login/logout, role helpers
│   │   └── WarehouseContext.tsx  # WebSocket + 4s polling fallback + revision deduplication
│   ├── lib/
│   │   ├── api.ts                # Fetch client, single-flight JWT refresh, error envelope
│   │   └── time.ts               # Local/UTC formatters & dwell age calculation
│   ├── pages/                    # Landing, Login, Register, Map, PalletDetail, Shuttle, History, Auditor, Users
│   ├── types/wms.ts              # Shared TypeScript interfaces
│   └── App.tsx                   # Route table
└── tests/
    ├── helpers/                  # env.ts & auth.ts
    └── e2e/                      # 01-auth-and-rbac .. 04-shuttle-auditor-admin specs
```

---

## 3. Architecture & Real-Time Sync Diagrams

```mermaid
flowchart TB
  Router["React Router v6<br/>(Code-Split Lazy Routes)"] --> Guards["ProtectedRoute & RoleGate<br/>(ADMIN / AUDITOR / TECHNICIAN)"]
  Guards --> Shell["AppShell<br/>(Responsive Navbar + Mobile Drawer + Sync Pill)"]
  Shell --> Pages["Pages: Map, PalletDetail, Shuttle, History, Auditor, Users"]
  Pages --> AuthCtx["AuthContext<br/>(JWT + Single-Flight Refresh)"]
  Pages --> WhCtx["WarehouseContext<br/>(WebSocket + 4s Polling Fallback)"]
  AuthCtx --> Api["lib/api.ts<br/>(Error Envelope + X-Idempotency-Key)"]
  WhCtx --> Api
```

```mermaid
stateDiagram-v2
  [*] --> Connecting: Authenticated
  Connecting --> WS_LIVE: WebSocket Open
  WS_LIVE --> WS_LIVE: Snapshot / Broadcast (revision > current)
  WS_LIVE --> POLLING_4S: WebSocket Closed / Error
  POLLING_4S --> POLLING_4S: Poll GET /warehouse/state/ every 4s (tab visible)
  POLLING_4S --> WS_LIVE: Reconnect Succeeded
```

---

## 4. Key Engineering Patterns & Code Snippets

### Safe Client-Side CSV Export (`HistoryPage.tsx` / `AuditorPage.tsx`)
```ts
const escapeCell = (val: unknown): string => {
  const raw = String(val ?? "");
  // Neutralize spreadsheet formula injection (=, +, -, @)
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
};
```

### Role-Gated Routing (`RouteGuards.tsx`)
- `ProtectedRoute` redirects unauthenticated users to `/login`.
- `RoleGate` enforces `ADMIN`, `AUDITOR`, and `TECHNICIAN` access, rendering `403 — Access Restricted` for unauthorized roles.

---

## 5. Commands Reference

```bash
cd frontend
npm install
npm start                    # Vite dev server (http://127.0.0.1:3000)
npx tsc --noEmit             # TypeScript type check
npm run build                # Production build (dist/)
npm test                     # Playwright E2E suite
```
