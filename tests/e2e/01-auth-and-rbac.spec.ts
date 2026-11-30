import { expect, test } from "@playwright/test";
import { loginViaUi } from "../helpers/auth";

test.describe("Authentication and RBAC", () => {
  test("redirects unauthenticated users from /map to /login and rejects invalid credentials", async ({ page }) => {
    await page.goto("/map");
    await expect(page).toHaveURL(/\/login/);

    await page.locator('input[type="text"]').fill("nonexistent_user");
    await page.locator('input[type="password"]').fill("wrong-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.locator("body")).toContainText(/invalid|credentials|unable|no active/i);
  });

  test("auditor sees read-only views and is blocked from /users", async ({ page }) => {
    await loginViaUi(page, "auditor");
    await expect(page.getByRole("button", { name: /load pallet/i })).toHaveCount(0);

    await page.goto("/auditor");
    await expect(page).toHaveURL(/\/auditor/);
    await expect(page.getByText(/Auditor Analytics Dashboard/i)).toBeVisible();

    await page.goto("/users");
    await expect(page.getByText(/403 — Access Restricted/i)).toBeVisible();
  });

  test("technician sees Load controls and is blocked from /auditor and /users", async ({ page }) => {
    await loginViaUi(page, "technician");
    await expect(page.getByRole("button", { name: /load pallet/i })).toBeVisible();

    await page.goto("/auditor");
    await expect(page.getByText(/403 — Access Restricted/i)).toBeVisible();

    await page.goto("/users");
    await expect(page.getByText(/403 — Access Restricted/i)).toBeVisible();
  });

  test("admin accesses all views including /users", async ({ page }) => {
    await loginViaUi(page, "admin");
    await page.goto("/users");
    await expect(page).toHaveURL(/\/users/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
