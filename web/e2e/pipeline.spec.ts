import { expect, test } from "@playwright/test";
import { logIn, submitInquiry, uniqueCustomer } from "./helpers";

test("owner finds the new lead, opens it and moves it to Contacted", async ({ page }) => {
  const customer = uniqueCustomer();
  await submitInquiry(page, customer);
  await logIn(page);

  // The new lead is listed and its detail page opens.
  await page.getByRole("link", { name: "Leads", exact: true }).click();
  await page.getByRole("link", { name: customer.name }).click();
  await expect(page).toHaveURL(/\/crm\/leads\/\d+$/);
  await expect(page.getByRole("heading", { name: customer.name })).toBeVisible();

  // Every lead starts in New; move it to Contacted from the pipeline board.
  await page.getByRole("link", { name: "Pipeline", exact: true }).click();
  const newColumn = page.getByRole("region", { name: "New leads" });
  await expect(newColumn.getByRole("link", { name: customer.name })).toBeVisible();
  await page.getByLabel(`Change status for ${customer.name}`).selectOption("Contacted");
  await page.getByRole("button", { name: `Update status for ${customer.name}` }).click();

  await expect(page.getByText("Status updated.")).toBeVisible();
  const contactedColumn = page.getByRole("region", { name: "Contacted leads" });
  await expect(contactedColumn.getByRole("link", { name: customer.name })).toBeVisible();
  await expect(newColumn.getByRole("link", { name: customer.name })).toHaveCount(0);
});
