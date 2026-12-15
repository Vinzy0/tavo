import { expect, test } from "@playwright/test";
import { submitInquiry, uniqueCustomer } from "./helpers";

test("customer submits the inquiry form and sees the success page", async ({ page }) => {
  await submitInquiry(page, uniqueCustomer());

  await expect(page.getByRole("heading", { name: "Inquiry received." })).toBeVisible();
});
