# AI Usage Disclosure — ApexGrid Logistics WMS

This document provides a transparent, engineering-level breakdown of how AI coding assistants were used during the development of the **ApexGrid Logistics** Warehouse Management System (`frontend/`), alongside the work driven, debugged, and verified directly by the developer.

**Overall Split:** Approximately **60% AI-assisted** (scaffolding, repetitive UI/test boilerplate, documentation drafting) and **40% developer-driven** (architecture, domain invariants, debugging, integration, and end-to-end verification).

---

## 1. Breakdown by Engineering Area

| Area | AI-Assisted (~60%) | Developer-Driven (~40%) |
| --- | --- | --- |
| **UI Components & Styling** | Initial Tailwind CSS layouts, modal/table scaffolding, responsive drawer markup, and Lucide icon wiring. | Industrial typography hierarchy, `5×5` viewport fit tuning, zero-emoji discipline, and accessibility/non-color cues. |
| **State & API Integration** | Boilerplate `fetch` wrapper structure, TypeScript interfaces, and initial React Context hooks. | Single-flight JWT refresh logic, `X-Idempotency-Key` replay handling, WebSocket + 4s polling fallback, and revision deduplication. |
| **End-to-End Testing** | Initial Playwright spec templates and helper stubs. | Debugging live locator/strict-mode failures, environment variable wiring (`EVAL_*`), and verifying real-time two-context sync. |
| **Documentation & Tooling** | Initial `README.md` structure, Mermaid diagram syntax, and `.gitignore` templates. | Verifying every route, command, and environment variable against the actual codebase and removing stale files. |

---

## 2. What Was Manually Engineered, Debugged & Verified

1. **Domain & RBAC Invariants:**
   - Enforced `A1` as a transient transfer point (never holding stored inventory) and `A2–E5` as the 24 physical storage bays.
   - Validated strict role boundaries (`ADMIN`, `AUDITOR`, `TECHNICIAN`) across `RoleGate` routes and UI controls.
2. **Contract Alignment & Error Handling:**
   - Aligned `HistoryPage.tsx` query parameters (`action`, `location`, `q`, `page`, `page_size`) and `MovementEvent` fields (`occurred_at`, `actor`, `location_code`) with the Django REST API.
   - Standardized `{"error": {"code", "message", "field_errors"}}` parsing across `LoadPalletModal`, `UnloadConfirmModal`, and `LoginPage`.
3. **Test Debugging & Live Verification:**
   - Diagnosed and fixed Playwright strict-mode locator collisions, modal form selectors, and `RouteGate` (`403 — Access Restricted`) assertions against live Django (`127.0.0.1:8000`) and Vite (`127.0.0.1:3000`) servers until all **9/9** E2E tests passed.
   - Verified `npx tsc --noEmit` and `npm run build` with zero TypeScript or Vite build errors.

---

## 3. Quality Gates Applied to All AI-Assisted Output

Every AI-generated or AI-modified file was reviewed and validated through:
- **Static Type Checking:** `tsc` (`npx tsc --noEmit`)
- **Production Bundling:** `npm run build` (`vite build`)
- **Live End-to-End Execution:** `npm test` (Playwright Chromium against live backend + frontend)
- **Security & Hygiene:** No hardcoded hosted credentials, safe CSV cell escaping against formula injection, and clean `.gitignore` rules.
