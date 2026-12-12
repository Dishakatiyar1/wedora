import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const findUnique = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique } } }));

import { POST } from "./route";

let ipCounter = 0;
function makeRequest(body: unknown, contentType = "application/json", ip = `check-client-${++ipCounter}`) {
  return new NextRequest("http://localhost:3000/api/auth/check-email", {
    method: "POST",
    headers: { "content-type": contentType, "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/auth/check-email", () => {
  beforeEach(() => findUnique.mockResolvedValue({ id: "user-1" }));

  it("rejects non-JSON content types", async () => {
    expect((await POST(makeRequest("email=x", "text/plain"))).status).toBe(415);
  });

  it("rejects invalid JSON", async () => {
    expect((await POST(makeRequest("{"))).status).toBe(400);
  });

  it("rejects malformed and oversized emails before querying Prisma", async () => {
    expect((await POST(makeRequest({ email: "bad-email" }))).status).toBe(400);
    expect((await POST(makeRequest({ email: `${"x".repeat(250)}@example.com` }))).status).toBe(400);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("rejects a large raw JSON body", async () => {
    const response = await POST(makeRequest({ email: `${"x".repeat(1200)}@example.com` }));
    expect(response.status).toBe(413);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("returns valid for a known account and normalizes the address", async () => {
    const response = await POST(makeRequest({ email: " Person@Example.com " }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ valid: true });
    expect(findUnique).toHaveBeenCalledWith({ where: { email: "person@example.com" }, select: { id: true } });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("returns a specific not-found response", async () => {
    findUnique.mockResolvedValueOnce(null);
    const response = await POST(makeRequest({ email: "missing@example.com" }));
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: "EMAIL_NOT_FOUND" } });
  });

  it("returns service unavailable when Prisma fails", async () => {
    findUnique.mockRejectedValueOnce(new Error("database unavailable"));
    const response = await POST(makeRequest({ email: "person@example.com" }));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "LOOKUP_UNAVAILABLE" } });
  });

  it("rate-limits repeated requests from a client", async () => {
    for (let index = 0; index < 8; index += 1) {
      await POST(makeRequest({ email: "missing@example.com" }, "application/json", "check-rate-limit-client"));
    }
    expect((await POST(makeRequest({ email: "person@example.com" }, "application/json", "check-rate-limit-client"))).status).toBe(429);
  });
});
