import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

export const TEST_PASSWORD = "Varia!Drive2026#Quality";
export const SUPER_ADMIN_EMAIL = "ayoub.louizat@ocpgroup.ma";
export const mutationHeaders = { "x-varia-request": "1" };

export function adminPassword() {
  const fromEnvironment = process.env.E2E_SUPER_ADMIN_PASSWORD ?? process.env.SUPER_ADMIN_PASSWORD;
  if (fromEnvironment) return fromEnvironment;
  for (const file of [".env", ".env.local", ".dev.vars"]) {
    try {
      const variables = readFileSync(path.resolve(file), "utf8");
      const match = /^SUPER_ADMIN_PASSWORD=(.+)$/m.exec(variables);
      if (match?.[1]) return match[1].trim();
    } catch {
      // File may be absent in CI when the password is injected as an env var.
    }
  }
  throw new Error("SUPER_ADMIN_PASSWORD is missing from the environment, .env, or .dev.vars");
}

export async function signupAndLoginEntity(page: Page, email: string, entity = "OCP — QA") {
  const signup = await page.request.post("/api/signup", {
    headers: mutationHeaders,
    data: {
      fullName: "QA Maintenance",
      email,
      entity,
      functionTitle: "Validation plateforme",
      password: TEST_PASSWORD,
    },
  });
  if (signup.status() !== 201 && signup.status() !== 409) {
    throw new Error(`Entity test account creation failed with HTTP ${signup.status()}`);
  }
  const login = await page.request.post("/api/session", {
    headers: mutationHeaders,
    data: { email, password: TEST_PASSWORD },
  });
  if (!login.ok()) throw new Error(`Entity test login failed with HTTP ${login.status()}`);
}

export async function loginAdminThroughApi(page: Page) {
  const login = await page.request.post("/api/session", {
    headers: mutationHeaders,
    data: { email: SUPER_ADMIN_EMAIL, password: adminPassword() },
  });
  if (!login.ok()) throw new Error(`Admin test login failed with HTTP ${login.status()}`);
}
