import { expect, test } from "@playwright/test";
import { blankRequest } from "../../app/features/variatech/lib/request-defaults";
import { loginAdminThroughApi, mutationHeaders, TEST_PASSWORD } from "./auth-helpers";

function requestMutationHeaders() {
  return { ...mutationHeaders, "x-idempotency-key": crypto.randomUUID() };
}

test("applique les frontières de sécurité et la validation des API", async ({ page }) => {
  const unverifiedSignup = await page.request.post("/api/signup", {
    data: { fullName: "Test QA", email: "qa@ocpgroup.ma", entity: "OCP — QA", password: TEST_PASSWORD },
  });
  expect(unverifiedSignup.status()).toBe(403);

  const forbiddenDomain = await page.request.post("/api/signup", {
    headers: mutationHeaders,
    data: { fullName: "Test QA", email: "qa@example.net", entity: "OCP — QA", password: TEST_PASSWORD },
  });
  expect(forbiddenDomain.status()).toBe(403);

  const lookalikeDomain = await page.request.post("/api/signup", {
    headers: mutationHeaders,
    data: { fullName: "Test QA", email: "qa@sub.ocpgroup.ma", entity: "OCP — QA", password: TEST_PASSWORD },
  });
  expect(lookalikeDomain.status()).toBe(403);

  const oversizedBody = await page.request.post("/api/signup", {
    headers: { ...mutationHeaders, "content-type": "application/json" },
    data: JSON.stringify({ fullName: "A".repeat(8_100), email: "qa@ocpgroup.ma", entity: "OCP — QA", password: TEST_PASSWORD }),
  });
  expect(oversizedBody.status()).toBe(413);

  const missingPassword = await page.request.post("/api/session", {
    headers: mutationHeaders,
    data: { email: "qa@ocpgroup.ma" },
  });
  expect(missingPassword.status()).toBe(400);

  const accountEmail = `qa.security.${Date.now()}@ocpgroup.ma`;
  const signup = await page.request.post("/api/signup", {
    headers: mutationHeaders,
    data: { fullName: "Test Sécurité", email: accountEmail, entity: "OCP — QA", password: TEST_PASSWORD },
  });
  expect(signup.status()).toBe(201);
  const wrongPassword = await page.request.post("/api/session", {
    headers: mutationHeaders,
    data: { email: accountEmail, password: "Wrong!Password2026" },
  });
  expect(wrongPassword.status()).toBe(401);
  const login = await page.request.post("/api/session", {
    headers: mutationHeaders,
    data: { email: accountEmail, password: TEST_PASSWORD },
  });
  expect(login.status()).toBe(200);
  expect(login.headers()["set-cookie"]).toContain("HttpOnly");
  expect(login.headers()["set-cookie"]).toMatch(/SameSite=Lax/i);

  const requestPayload = {
    ...blankRequest,
    entity: "OCP — QA",
    email: accountEmail,
    requesterName: "Test Sécurité",
    documentIds: [99_999],
  };

  const impossibleDate = await page.request.post("/api/requests", {
    headers: requestMutationHeaders(),
    data: { ...requestPayload, desiredDate: "2027-02-31" },
  });
  expect(impossibleDate.status()).toBe(400);
  await expect(impossibleDate.json()).resolves.toMatchObject({ code: "VALIDATION_ERROR" });

  const coercedNumber = await page.request.post("/api/requests", {
    headers: requestMutationHeaders(),
    data: { ...requestPayload, desiredDate: "2027-12-01", motorPowerKw: "75" },
  });
  expect(coercedNumber.status()).toBe(400);
  await expect(coercedNumber.json()).resolves.toMatchObject({ code: "VALIDATION_ERROR" });

  const controlCharacter = await page.request.post("/api/requests", {
    headers: requestMutationHeaders(),
    data: { ...requestPayload, desiredDate: "2027-12-01", equipmentName: "Pompe\u0000injectée" },
  });
  expect(controlCharacter.status()).toBe(400);
  await expect(controlCharacter.json()).resolves.toMatchObject({ code: "VALIDATION_ERROR" });

  const requestsResponse = await page.request.get("/api/requests");
  expect(requestsResponse.status()).toBe(200);
  const requestsBody = await requestsResponse.json() as { requests: Array<Record<string, unknown>> };
  expect(requestsBody.requests.length).toBeGreaterThan(0);
  for (const item of requestsBody.requests) {
    expect(item).not.toHaveProperty("partnerReference");
    expect(item).not.toHaveProperty("partnerModel");
    expect(item).not.toHaveProperty("purchaseCost");
  }

  const archiveDenied = await page.request.get("/api/requests/archive?scope=consolidated");
  expect(archiveDenied.status()).toBe(403);

  const forbiddenUpdate = await page.request.patch("/api/requests", {
    headers: mutationHeaders,
    data: { id: requestsBody.requests[0].id, status: "Validée" },
  });
  expect(forbiddenUpdate.status()).toBe(403);

  await loginAdminThroughApi(page);
  const consolidatedZip = await page.request.get("/api/requests/archive?scope=consolidated");
  expect(consolidatedZip.status()).toBe(200);
  expect(consolidatedZip.headers()["content-type"]).toContain("zip");
  expect((await consolidatedZip.body()).subarray(0, 2).toString()).toBe("PK");
});
