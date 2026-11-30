import { ApiErrorEnvelope } from "../types/wms";

export function getApiBaseUrl(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  const raw =
    env.VITE_API_BASE_URL ||
    env.REACT_APP_API_BASE_URL ||
    env.API_BASE_URL ||
    "http://127.0.0.1:8000";
  return raw.replace(/\/+$/, "");
}

export function getWsBaseUrl(): string {
  const api = getApiBaseUrl();
  if (api.startsWith("https://")) {
    return api.replace(/^https:\/\//, "wss://");
  }
  return api.replace(/^http:\/\//, "ws://");
}

export class ApiException extends Error {
  status: number;
  envelope: ApiErrorEnvelope;

  constructor(status: number, envelope: ApiErrorEnvelope) {
    super(envelope.message || "Request failed");
    this.status = status;
    this.envelope = envelope;
  }
}

const ACCESS_KEY = "apexgrid_access_token";
const REFRESH_KEY = "apexgrid_refresh_token";

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(access: string, refresh?: string): void {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) {
    localStorage.setItem(REFRESH_KEY, refresh);
  }
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function isTokenExpiringSoon(token: string, bufferSeconds = 30): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (!payload.exp) return false;
    return Date.now() >= (payload.exp - bufferSeconds) * 1000;
  } catch {
    return true;
  }
}

let sessionExpiredHandler: (() => void) | null = null;
export function registerSessionExpiredHandler(handler: () => void): void {
  sessionExpiredHandler = handler;
}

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
        clearTokens();
        sessionExpiredHandler?.();
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

const NO_REFRESH_PATHS = ["/api/v1/auth/login/", "/api/v1/auth/register/", "/api/v1/auth/refresh/"];

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }

  let token = getAccessToken();
  if (token && !NO_REFRESH_PATHS.some((p) => path.startsWith(p)) && isTokenExpiringSoon(token)) {
    const refreshed = await refreshAccessToken();
    if (refreshed) token = refreshed;
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(url, { ...options, headers });

  if (
    res.status === 401 &&
    retryOn401 &&
    !NO_REFRESH_PATHS.some((p) => path.startsWith(p)) &&
    getRefreshToken()
  ) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      const retryRes = await fetch(url, { ...options, headers });
      return handleResponse<T>(retryRes);
    }
  }

  return handleResponse<T>(res);
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    const errObj = (data as { error?: ApiErrorEnvelope } | null)?.error;
    if (errObj) {
      throw new ApiException(res.status, errObj);
    }
    throw new ApiException(res.status, {
      code: `HTTP_${res.status}`,
      message: (data as { detail?: string } | null)?.detail || res.statusText || "Request failed",
    });
  }

  return data as T;
}
