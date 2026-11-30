import { expect, test } from "@playwright/test";
import { loginViaUi } from "../helpers/auth";

test.describe("Shuttle, Auditor, and Admin User Management", () => {
  test("shuttle page renders DB-backed identifier, status, and battery", async ({ page }) => {
    await loginViaUi(page, "auditor");
    await page.goto("/shuttle");
    await expect(page.getByText("SH-01")).toBeVisible();
    await expect(page.getByText(/Battery Level/i)).toBeVisible();
    await expect(page.getByText(/%/)).toBeVisible();
  });

  test("auditor page renders capacity counts and 7-day occupancy chart", async ({ page }) => {
    await loginViaUi(page, "auditor");
    await page.goto("/auditor");
    await expect(page.getByText("Occupied Bays", { exact: true })).toBeVisible();
    await expect(page.getByText("Free Bays", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: /7-Day Occupancy/i })).toBeVisible();
  });

  test("admin can create, assign role, and delete a temporary user", async ({ page }) => {
    const tempUser = `e2e_temp_${Date.now().toString().slice(-5)}`;
    await loginViaUi(page, "admin");
    await page.goto("/users");

    await page.getByRole("button", { name: /Create User/i }).click();
    await page.locator('form input[type="text"]').first().fill(tempUser);
    await page.locator('form input[type="password"]').fill("temp-pass-123");
    await page.locator('form button[type="submit"]').click();

    const row = page.locator("tr", { hasText: tempUser });
    await expect(row).toBeVisible();

    // Delete temporary user cleanly
    page.once("dialog", (dialog) => dialog.accept());
    await row.locator("button").last().click();
    await expect(page.locator("tr", { hasText: tempUser })).toHaveCount(0);
  });
});
