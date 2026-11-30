import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { WarehouseState } from "../types/wms";
import { apiFetch, getAccessToken, getWsBaseUrl } from "../lib/api";
import { useAuth } from "./AuthContext";

export type SyncMode = "WS_LIVE" | "POLLING" | "CONNECTING";

interface WarehouseContextValue {
  state: WarehouseState | null;
  loading: boolean;
  error: string | null;
  syncMode: SyncMode;
  lastSyncedAt: string | null;
  refreshNow: () => Promise<void>;
  applySnapshot: (snapshot: WarehouseState) => void;
}

const WarehouseContext = createContext<WarehouseContextValue | undefined>(undefined);

export const WarehouseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [state, setState] = useState<WarehouseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncMode, setSyncMode] = useState<SyncMode>("CONNECTING");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const revisionRef = useRef<number>(-1);
  const wsRef = useRef<WebSocket | null>(null);

  const applySnapshot = useCallback((snapshot: WarehouseState) => {
    revisionRef.current = Math.max(revisionRef.current, snapshot.revision);
    setState(snapshot);
    setLastSyncedAt(new Date().toISOString());
    setError(null);
    setLoading(false);
  }, []);

  const refreshNow = useCallback(async () => {
    if (!user) return;
    try {
      const snapshot = await apiFetch<WarehouseState>("/api/v1/warehouse/state/");
      applySnapshot(snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch warehouse state");
      setLoading(false);
    }
  }, [user, applySnapshot]);

  // Initial hydration
  useEffect(() => {
    if (!user) {
      setState(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    refreshNow();
  }, [user, refreshNow]);

  // WebSocket connection + auto-reconnect
  useEffect(() => {
    if (!user) return;

    let closedIntentionally = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const token = getAccessToken();
      if (!token) return;
      const wsUrl = `${getWsBaseUrl()}/ws/warehouse/?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setSyncMode("WS_LIVE");
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === "warehouse.updated") {
            const incomingRev = Number(payload.revision ?? 0);
            if (incomingRev > revisionRef.current) {
              refreshNow();
            }
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (!closedIntentionally) {
          setSyncMode("POLLING");
          reconnectTimer = window.setTimeout(connect, 4000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      closedIntentionally = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [user, refreshNow]);

  // Visibility-aware 4-second fallback polling
  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshNow();
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [user, refreshNow]);

  return (
    <WarehouseContext.Provider
      value={{ state, loading, error, syncMode, lastSyncedAt, refreshNow, applySnapshot }}
    >
      {children}
    </WarehouseContext.Provider>
  );
};

export function useWarehouse(): WarehouseContextValue {
  const ctx = useContext(WarehouseContext);
  if (!ctx) {
    throw new Error("useWarehouse must be used within WarehouseProvider");
  }
  return ctx;
}
