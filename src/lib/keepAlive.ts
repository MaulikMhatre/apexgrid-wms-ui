import { getApiBaseUrl } from "./api";

const DEFAULT_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes (600,000 ms)

export function startKeepAlive(
  intervalMs: number = Number(import.meta.env.VITE_KEEP_ALIVE_INTERVAL_MS) || DEFAULT_INTERVAL_MS
): () => void {
  if (import.meta.env.VITE_KEEP_ALIVE_ENABLED === "false") {
    return () => {};
  }

  const ping = async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      await fetch(`${getApiBaseUrl()}/health/`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
    } catch {
      // Silently ignore transient network/timeout errors to avoid console spam
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const timerId = window.setInterval(ping, intervalMs);
  return () => window.clearInterval(timerId);
}
