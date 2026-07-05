// Playwright E2E smoke suite.
// Run: `npx playwright test` (install via `npm i -D @playwright/test && npx playwright install`).
import { test, expect } from "@playwright/test";

test("landing page renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Gainly" })).toBeVisible();
});

// Public signup has no role choice — everyone signs up as a client.
// Coaches are created via admin invite only.
test("client can sign up and reach dashboard", async ({ page }) => {
  const suffix = Math.random().toString(36).slice(2, 8);
  await page.goto("/signup");
  await page.getByLabel("Nimi").fill("Test Client");
  await page.getByLabel("Sähköposti").fill(`client-${suffix}@example.com`);
  await page.getByLabel("Salasana").fill("password123");
  await page.getByRole("button", { name: /luo tili/i }).click();
  await expect(page).toHaveURL(/\/client\/dashboard/);
});
