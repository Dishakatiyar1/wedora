import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  userFindFirst: vi.fn(),
  verificationCreate: vi.fn(),
  verificationDelete: vi.fn(),
  sendEmail: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findFirst: mocks.userFindFirst },
    verification: { create: mocks.verificationCreate, delete: mocks.verificationDelete },
  },
}));
vi.mock("@/lib/email", () => ({
  escapeHtml: (value: string) => value.replace(/[&<>"']/g, "_"),
  sendTransactionalEmail: mocks.sendEmail,
}));
vi.mock("@/lib/rate-limit", () => ({ takeRateLimit: mocks.rateLimit }));

import { POST } from "./route";

const user = { id: "user-1", name: "Aanya", email: "person@example.com" };
let ipCounter = 0;

function makeRequest(body: unknown, options: { contentType?: string; ip?: string; origin?: string; contentLength?: string } = {}) {
  const headers = new Headers({
    "content-type": options.contentType ?? "application/json",
    "x-forwarded-for": options.ip ?? `test-client-${++ipCounter}`,
  });
  if (options.origin) headers.set("origin", options.origin);
  if (options.contentLength) headers.set("content-length", options.contentLength);
  return new NextRequest("http://localhost:3000/api/auth/password-reset/request", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/auth/password-reset/request", () => {
  beforeEach(() => {
    process.env.APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    process.env.EMAIL_PROVIDER = "gmail";
    mocks.userFindFirst.mockResolvedValue(user);
    mocks.verificationCreate.mockResolvedValue({ id: "verification-1" });
    mocks.verificationDelete.mockResolvedValue({ id: "verification-1" });
    mocks.sendEmail.mockResolvedValue(undefined);
    mocks.rateLimit.mockResolvedValue(true);
  });

  it("rejects non-JSON requests", async () => {
    const response = await POST(makeRequest("email=person%40example.com", { contentType: "text/plain" }));
    expect(response.status).toBe(415);
  });

  it("rejects an oversized request", async () => {
    const response = await POST(makeRequest({ email: "person@example.com" }, { contentLength: "2048" }));
    expect(response.status).toBe(413);
  });

  it("limits the actual body size even when Content-Length is absent", async () => {
    const response = await POST(makeRequest({ email: `${"x".repeat(1200)}@example.com` }));
    expect(response.status).toBe(413);
  });

  it("rejects a cross-origin reset request", async () => {
    const response = await POST(makeRequest({ email: "person@example.com" }, { origin: "https://attacker.example" }));
    expect(response.status).toBe(403);
    expect(mocks.userFindFirst).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON without querying the database", async () => {
    const response = await POST(makeRequest("{"));
    expect(response.status).toBe(400);
    expect(mocks.userFindFirst).not.toHaveBeenCalled();
  });

  it.each(["", "invalid", "person@localhost", "x".repeat(255) + "@example.com"])(
    "rejects invalid email input (%s)", async (email) => {
      const response = await POST(makeRequest({ email }));
      expect(response.status).toBe(400);
      expect(mocks.userFindFirst).not.toHaveBeenCalled();
    },
  );

  it("returns the same response for an unregistered email without sending mail", async () => {
    mocks.userFindFirst.mockResolvedValue(null);
    const response = await POST(makeRequest({ email: "missing@example.com" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: expect.stringMatching(/if an account exists/i) });
    expect(mocks.verificationCreate).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("performs a case-insensitive account lookup", async () => {
    await POST(makeRequest({ email: "Person@Example.com" }));
    expect(mocks.userFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { email: { equals: "Person@Example.com", mode: "insensitive" } },
    }));
  });

  it("stores a one-hour reset token and sends the matching callback link", async () => {
    const response = await POST(makeRequest({ email: "person@example.com" }));
    const tokenRecord = mocks.verificationCreate.mock.calls[0][0].data;
    const sentEmail = mocks.sendEmail.mock.calls[0][0];
    const resetLink = sentEmail.text.match(/https?:\/\/\S+/)?.[0];

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: expect.stringMatching(/if an account exists/i) });
    expect(tokenRecord).toMatchObject({ value: user.id });
    expect(tokenRecord.identifier).toMatch(/^reset-password:[A-Za-z0-9_-]+$/);
    expect(tokenRecord.expiresAt.getTime()).toBeGreaterThan(Date.now() + 59 * 60 * 1000);
    expect(tokenRecord.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 60 * 60 * 1000);
    expect(resetLink).toMatch(/^http:\/\/localhost:3000\/api\/auth\/reset-password\/[A-Za-z0-9_-]+\?callbackURL=/);
    expect(decodeURIComponent(resetLink ?? "")).toContain("http://localhost:3000/reset-password");
  });

  it("does not create a reset token when account lookup fails", async () => {
    mocks.userFindFirst.mockRejectedValue(new Error("database unavailable"));
    const response = await POST(makeRequest({ email: "person@example.com" }));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "LOOKUP_UNAVAILABLE" } });
    expect(mocks.verificationCreate).not.toHaveBeenCalled();
  });

  it("keeps the response private if reset-token persistence fails", async () => {
    mocks.verificationCreate.mockRejectedValueOnce(new Error("database write failed"));
    const response = await POST(makeRequest({ email: "person@example.com" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: expect.stringMatching(/if an account exists/i) });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("removes the unused token when Gmail is not configured", async () => {
    mocks.sendEmail.mockRejectedValue(new Error("Add GMAIL_USER and a Google App Password in .env."));
    const response = await POST(makeRequest({ email: "person@example.com" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: expect.stringMatching(/if an account exists/i) });
    expect(mocks.verificationDelete).toHaveBeenCalledWith({ where: { id: expect.any(String) } });
  });

  it("reports SMTP failures and deletes the unusable reset token", async () => {
    mocks.sendEmail.mockRejectedValue(new Error("Invalid login"));
    const response = await POST(makeRequest({ email: "person@example.com" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: expect.stringMatching(/if an account exists/i) });
    expect(mocks.verificationDelete).toHaveBeenCalledOnce();
  });

  it("keeps provider details private when Resend rejects a reset email", async () => {
    process.env.EMAIL_PROVIDER = "resend";
    mocks.sendEmail.mockRejectedValue(new Error("Resend rejected the email request (HTTP 403): domain is not verified"));
    const response = await POST(makeRequest({ email: "person@example.com" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: expect.stringMatching(/if an account exists/i) });
    expect(mocks.verificationDelete).toHaveBeenCalledOnce();
  });

  it("rate limits repeated reset requests from one client", async () => {
    mocks.rateLimit.mockResolvedValueOnce(false);
    const limited = await POST(makeRequest({ email: "missing@example.com" }, { ip: "rate-limit-reset-test" }));
    expect(limited.status).toBe(429);
    expect(mocks.rateLimit).toHaveBeenCalledWith("reset-ip", "rate-limit-reset-test", 6, 600);
  });

  it("silently limits repeated requests for the same email", async () => {
    mocks.rateLimit.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const response = await POST(makeRequest({ email: "Person@Example.com" }));
    expect(response.status).toBe(200);
    expect(mocks.rateLimit).toHaveBeenCalledWith("reset-email", "person@example.com", 3, 900);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("fails closed when shared rate limiting is unavailable", async () => {
    mocks.rateLimit.mockRejectedValueOnce(new Error("database unavailable"));
    expect((await POST(makeRequest({ email: "person@example.com" }))).status).toBe(503);
    expect(mocks.userFindFirst).not.toHaveBeenCalled();
  });
});
