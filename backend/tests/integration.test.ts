import { describe, test, expect } from "bun:test";
import { api, authenticatedApi, signUpTestUser, expectStatus, connectWebSocket, connectAuthenticatedWebSocket, waitForMessage } from "./helpers";

describe("API Integration Tests", () => {
  let authToken: string;
  let entryId: string;

  test("Sign up test user", async () => {
    const { token } = await signUpTestUser();
    authToken = token;
    expect(authToken).toBeDefined();
  });

  test("Create journal entry", async () => {
    const res = await authenticatedApi("/api/entries", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "My First Entry",
        body: "This is my first journal entry",
        entry_date: "2026-03-20",
      }),
    });
    await expectStatus(res, 201);
    const data = await res.json();
    entryId = data.id;
    expect(data.title).toBe("My First Entry");
  });

  test("Get journal entry by ID", async () => {
    const res = await authenticatedApi(`/api/entries/${entryId}`, authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.id).toBe(entryId);
  });

  test("Get all journal entries", async () => {
    const res = await authenticatedApi("/api/entries", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(Array.isArray(data.entries)).toBe(true);
  });

  test("Get entry statistics", async () => {
    const res = await authenticatedApi("/api/entries/stats", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(typeof data.total_entries).toBe("number");
    expect(typeof data.entries_with_photos).toBe("number");
  });

  test("Update journal entry", async () => {
    const res = await authenticatedApi(`/api/entries/${entryId}`, authToken, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Updated Entry",
      }),
    });
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.title).toBe("Updated Entry");
  });

  test("Get non-existent entry returns 404", async () => {
    const res = await authenticatedApi(
      "/api/entries/00000000-0000-0000-0000-000000000000",
      authToken
    );
    await expectStatus(res, 404);
  });

  test("Create entry with missing required fields", async () => {
    const res = await authenticatedApi("/api/entries", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Missing body and date" }),
    });
    await expectStatus(res, 400, 422);
  });

  test("Delete journal entry", async () => {
    const res = await authenticatedApi(
      `/api/entries/${entryId}`,
      authToken,
      { method: "DELETE" }
    );
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.success).toBe(true);
  });

  test("Verify deleted entry returns 404", async () => {
    const res = await authenticatedApi(`/api/entries/${entryId}`, authToken);
    await expectStatus(res, 404);
  });

  test("Unauthenticated request returns 401", async () => {
    const res = await api("/api/entries");
    await expectStatus(res, 401);
  });
});
