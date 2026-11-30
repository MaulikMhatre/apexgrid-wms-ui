import { expect, test } from "@playwright/test";
import { cleanupPalletIfStored, getFirstFreeBay, loginViaUi } from "../helpers/auth";

test.describe("Warehouse Load & Unload Lifecycle", () => {
  test("technician loads a pallet into a free bay, inspects it, unloads via A1, and verifies history", async ({ page }) => {
    const bay = await getFirstFreeBay();
    const palletNumber = `PLT-E2E-${Date.now().toString().slice(-6)}`;
    const barcode = `BC-${Date.now().toString().slice(-6)}`;

    try {
      await loginViaUi(page, "technician");

      // Verify A1 transfer badge
      await expect(page.getByTestId("grid-cell-A1")).toContainText(/TRANSFER/i);

      // Click free bay and open Load modal
      await page.getByTestId(`grid-cell-${bay}`).click();
      await page.getByRole("button", { name: new RegExp(`Load Pallet into ${bay}`, "i") }).click();

      const textInputs = page.locator('form input[type="text"]');
      await textInputs.nth(0).fill(palletNumber);
      await textInputs.nth(1).fill(barcode);
      await textInputs.nth(2).fill("E2E Test Assembly");
      await page.getByRole("button", { name: /Confirm Load/i }).click();

      // Post-load receipt & occupied state
      await expect(page.getByText(new RegExp(`Loaded pallet ${palletNumber}`, "i"))).toBeVisible();
      await expect(page.getByTestId(`grid-cell-${bay}`)).toContainText(palletNumber);

      // Navigate to pallet detail page
      await page.getByRole("link", { name: palletNumber }).first().click();
      await expect(page).toHaveURL(new RegExp(`/pallets/${palletNumber}`));
      await expect(page.getByText("E2E Test Assembly")).toBeVisible();

      // Return to bay and unload via A1
      await page.goto(`/map/bay/${bay}`);
      await page.getByRole("button", { name: /Unload Pallet via A1/i }).click();
      await page.getByRole("button", { name: /Confirm Unload/i }).click();

      await expect(page.getByText(new RegExp(`Unloaded pallet ${palletNumber}`, "i"))).toBeVisible();
      await expect(page.getByTestId(`grid-cell-${bay}`)).toContainText(/FREE/i);

      // Verify LOAD and UNLOAD in /history
      await page.goto("/history");
      await page.getByPlaceholder(/Filter pallet/i).fill(palletNumber);
      await expect(page.locator("tbody")).toContainText("LOAD");
      await expect(page.locator("tbody")).toContainText("UNLOAD");
    } finally {
      await cleanupPalletIfStored(bay).catch(() => {});
    }
  });
});
