import { expect, test } from "@playwright/test";
import { logIn, submitInquiry, uniqueCustomer } from "./helpers";

test("owner drafts an AI reply, edits it and approves sending to the sandbox outbox", async ({ page }) => {
  const customer = uniqueCustomer();
  await submitInquiry(page, customer);
  await logIn(page);
  await page.goto("/crm/leads");
  await page.getByRole("link", { name: customer.name }).click();

  // Drafting only creates text. The API's fake AI provider (E2E_FAKE_AI=true) returns a fixed draft.
  await page.getByRole("button", { name: "Draft reply" }).first().click();
  await expect(page.getByText("Draft reply generated. Review and edit it before sending.")).toBeVisible();
  const message = page.getByLabel("Message");
  await expect(message).toHaveValue(/thanks for contacting us/);

  // EMAIL_TRANSPORT=log: the page says sending is captured, not delivered.
  await expect(page.getByText("Sandbox mode: this message will be captured")).toBeVisible();

  // The owner reviews and edits the draft, then approves it by pressing Send.
  await message.fill("Hi, thanks for reaching out. We can visit on March 15. Reply to confirm.");
  await page.getByRole("button", { name: "Send email" }).click();

  await expect(
    page.getByText(`Captured in the sandbox outbox for ${customer.email}; no email was delivered.`),
  ).toBeVisible();
});
