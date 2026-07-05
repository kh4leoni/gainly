// Admin portal E2E: forced MFA, TOTP enroll, roster render, role gates.
// Needs local Supabase + seeded users (supabase/scripts/seed-users.ts).
import { test, expect } from "@playwright/test";
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Local CLI stack's well-known service key (same as seed-users.ts).
const LOCAL_SERVICE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

// Wipe the seeded admin's TOTP factors before AND after: before so every
// run exercises the full enroll path, after so the test doesn't leave a
// verified factor (with a secret only the test knew) locking the local
// admin@gainly.local account into challenge mode.
async function wipeAdminFactors() {
  const svc = createClient(
    process.env.SUPABASE_URL ?? "http://127.0.0.1:54321",
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? LOCAL_SERVICE_KEY,
    { auth: { persistSession: false } }
  );
  const { data } = await svc.rpc("auth_user_by_email", { _email: "admin@gainly.local" });
  const adminId = data?.[0]?.id;
  if (!adminId) return;
  const { data: factors } = await svc.auth.admin.mfa.listFactors({ userId: adminId });
  for (const f of factors?.factors ?? []) {
    await svc.auth.admin.mfa.deleteFactor({ id: f.id, userId: adminId });
  }
}

test.beforeAll(wipeAdminFactors);
test.afterAll(wipeAdminFactors);

function base32Decode(s: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0,
    value = 0;
  const out: number[] = [];
  for (const c of s.replace(/=+$/, "").toUpperCase()) {
    const idx = alphabet.indexOf(c);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function totp(secret: string, at = Date.now()): string {
  const counter = Math.floor(at / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", base32Decode(secret)).update(buf).digest();
  const offset = h[h.length - 1]! & 0x0f;
  const code =
    ((h[offset]! & 0x7f) << 24) | (h[offset + 1]! << 16) | (h[offset + 2]! << 8) | h[offset + 3]!;
  return String(code % 1_000_000).padStart(6, "0");
}

test("admin is forced through MFA and lands on the coach roster", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Sähköposti").fill("admin@gainly.local");
  await page.getByLabel("Salasana").fill("password");
  await page.getByRole("button", { name: /kirjaudu/i }).click();

  // aal1 admin → middleware forces /admin/mfa
  await expect(page).toHaveURL(/\/admin\/mfa/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: /kaksivaiheinen/i })).toBeVisible();

  // Enroll: read the secret shown under the QR, compute the code locally.
  const secret = await page.locator("p.font-mono").innerText({ timeout: 15_000 });
  await page.getByPlaceholder("000000").fill(totp(secret.trim()));
  await page.getByRole("button", { name: /vahvista/i }).click();

  await expect(page).toHaveURL(/\/admin\/coaches/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Valmentajat" })).toBeVisible();
  await expect(page.getByText("coach@gainly.local").first()).toBeVisible();
});

test("coach cannot reach /admin", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Sähköposti").fill("coach@gainly.local");
  await page.getByLabel("Salasana").fill("password");
  await page.getByRole("button", { name: /kirjaudu/i }).click();
  await expect(page).toHaveURL(/\/coach\/dashboard/, { timeout: 15_000 });

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/coach\/dashboard/, { timeout: 15_000 });
});
