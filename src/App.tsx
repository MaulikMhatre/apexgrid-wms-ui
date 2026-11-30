import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { startKeepAlive } from "./lib/keepAlive";
import { AuthProvider } from "./context/AuthContext";
import { WarehouseProvider } from "./context/WarehouseContext";
import { ProtectedRoute, RoleGate } from "./components/RouteGuards";
import { AppShell } from "./components/AppShell";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { MapPage } from "./pages/MapPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ErrorBoundary } from "./components/ErrorBoundary";

const ShuttlePage = lazy(() => import("./pages/ShuttlePage"));
const AuditorPage = lazy(() => import("./pages/AuditorPage"));
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const PalletDetailPage = lazy(() => import("./pages/PalletDetailPage"));
const UsersPage = lazy(() => import("./pages/UsersPage"));

const PageFallback = () => (
  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 animate-pulse">
    Loading view...
  </div>
);

export function App() {
  useEffect(() => startKeepAlive(), []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
      <AuthProvider>
        <WarehouseProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <RoleGate allowedRoles={["ADMIN"]}>
                      <MapPage />
                    </RoleGate>
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/technician"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <RoleGate allowedRoles={["ADMIN", "TECHNICIAN"]}>
                      <MapPage />
                    </RoleGate>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/map"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <MapPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/map/bay/:locationCode"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <MapPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/pallets/:palletNumber"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <Suspense fallback={<PageFallback />}>
                      <PalletDetailPage />
                    </Suspense>
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/shuttle"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <Suspense fallback={<PageFallback />}>
                      <ShuttlePage />
                    </Suspense>
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <RoleGate allowedRoles={["ADMIN", "AUDITOR", "TECHNICIAN"]}>
                      <Suspense fallback={<PageFallback />}>
                        <HistoryPage />
                      </Suspense>
                    </RoleGate>
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/auditor"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <RoleGate allowedRoles={["ADMIN", "AUDITOR"]}>
                      <Suspense fallback={<PageFallback />}>
                        <AuditorPage />
                      </Suspense>
                    </RoleGate>
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <RoleGate allowedRoles={["ADMIN"]}>
                      <Suspense fallback={<PageFallback />}>
                        <UsersPage />
                      </Suspense>
                    </RoleGate>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </WarehouseProvider>
      </AuthProvider>
    </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
