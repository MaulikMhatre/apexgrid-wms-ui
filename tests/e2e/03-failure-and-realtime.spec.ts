import { expect, test } from "@playwright/test";
import { cleanupPalletIfStored, getFirstFreeBay, loginViaUi } from "../helpers/auth";

test.describe("Failure Handling and Real-Time Sync", () => {
  test("rejects duplicate active pallet number and updates second browser context within 5s", async ({ browser }) => {
    const bay1 = await getFirstFreeBay();
    const palletNumber = `PLT-RT-${Date.now().toString().slice(-6)}`;

    const techContext = await browser.newContext();
    const auditorContext = await browser.newContext();
    const techPage = await techContext.newPage();
    const auditorPage = await auditorContext.newPage();

    try {
      await loginViaUi(techPage, "technician");
      await loginViaUi(auditorPage, "auditor");

      // Technician loads pallet into bay1
      await techPage.getByTestId(`grid-cell-${bay1}`).click();
      await techPage.getByRole("button", { name: new RegExp(`Load Pallet into ${bay1}`, "i") }).click();
      const techInputs = techPage.locator('form input[type="text"]');
      await techInputs.nth(0).fill(palletNumber);
      await techInputs.nth(1).fill(`BC-${Date.now().toString().slice(-6)}`);
      await techInputs.nth(2).fill("Realtime Sync Item");
      await techPage.getByRole("button", { name: /Confirm Load/i }).click();

      await expect(techPage.getByTestId(`grid-cell-${bay1}`)).toContainText(palletNumber);

      // Auditor's /map updates automatically within 5s without manual reload
      await expect(auditorPage.getByTestId(`grid-cell-${bay1}`)).toContainText(palletNumber, {
        timeout: 5000,
      });

      // Attempt duplicate active pallet number into another free bay
      const bay2 = await getFirstFreeBay();
      await techPage.getByTestId(`grid-cell-${bay2}`).click();
      await techPage.getByRole("button", { name: new RegExp(`Load Pallet into ${bay2}`, "i") }).click();
      const dupInputs = techPage.locator('form input[type="text"]');
      await dupInputs.nth(0).fill(palletNumber);
      await dupInputs.nth(1).fill("BC-DUP-999");
      await dupInputs.nth(2).fill("Duplicate Test");
      await techPage.getByRole("button", { name: /Confirm Load/i }).click();

      await expect(techPage.locator("form")).toContainText(/already|active|exists|conflict/i);
    } finally {
      await cleanupPalletIfStored(bay1).catch(() => {});
      await techContext.close();
      await auditorContext.close();
    }
  });
});
