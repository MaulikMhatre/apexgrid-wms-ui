import { expect, Page } from "@playwright/test";
import { ENV, requireRoleCreds } from "./env";

export async function loginViaUi(page: Page, role: "admin" | "auditor" | "technician") {
  const { username, password } = requireRoleCreds(role);
  await page.goto("/login");
  await page.locator('input[type="text"]').fill(username);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/map/);
}

export async function apiLogin(role: "admin" | "auditor" | "technician"): Promise<string> {
  const { username, password } = requireRoleCreds(role);
  const res = await fetch(`${ENV.apiBaseUrl}/api/v1/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    throw new Error(`API login failed for ${role}: ${res.status}`);
  }
  const data = (await res.json()) as { access: string };
  return data.access;
}

export async function getFirstFreeBay(): Promise<string> {
  const token = await apiLogin("technician");
  const res = await fetch(`${ENV.apiBaseUrl}/api/v1/warehouse/state/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { locations: Array<{ code: string; state: string }> };
  const free = data.locations.find((l) => l.state === "FREE");
  if (!free) throw new Error("No free bay available for E2E test");
  return free.code;
}

export async function cleanupPalletIfStored(locationCode: string) {
  const token = await apiLogin("technician");
  await fetch(`${ENV.apiBaseUrl}/api/v1/warehouse/unload/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ location_code: locationCode }),
  });
}
