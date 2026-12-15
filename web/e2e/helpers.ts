import { expect, type Page } from "@playwright/test";

// The owner account seeded with `python -m app.create_user` before the suite runs.
export const OWNER_EMAIL = process.env.E2E_OWNER_EMAIL ?? "owner@example.com";
export const OWNER_PASSWORD = process.env.E2E_OWNER_PASSWORD ?? "e2e-owner-password";

/** A name no other run has used, so each test can find its own lead. */
export function uniqueCustomer() {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return { name: `E2E Customer ${id}`, email: `e2e-${id}@example.com` };
}

/** Fill in and submit the public inquiry form, then wait for the success page. */
export async function submitInquiry(page: Page, customer: { name: string; email: string }) {
  await page.goto("/inquiry");
  await page.getByLabel("Customer name").fill(customer.name);
  await page.getByLabel("Email").fill(customer.email);
  await page.getByLabel("Phone number").fill("+1 555 0100");
  await page.getByLabel("Service type").selectOption("Deep Cleaning");
  await page.getByLabel("Property type").selectOption("House");
  await page.getByLabel("Preferred date").fill("2027-03-15");
  await page.getByLabel("What should we know?").fill("Please deep clean the kitchen and two bedrooms.");
  await page.getByRole("button", { name: "Send inquiry" }).click();
  await expect(page).toHaveURL("/inquiry/success");
}

/** Sign in as the owner and wait for the CRM dashboard. */
export async function logIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(OWNER_EMAIL);
  await page.getByLabel("Password").fill(OWNER_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/crm");
}
