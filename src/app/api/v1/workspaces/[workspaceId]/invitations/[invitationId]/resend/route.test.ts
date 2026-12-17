import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  membershipFind: vi.fn(),
  invitationFind: vi.fn(),
  invitationUpdate: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    membership: { findUnique: mocks.membershipFind },
    workspaceInvitation: { findFirst: mocks.invitationFind, update: mocks.invitationUpdate },
  },
}));
vi.mock("@/lib/email", () => ({ escapeHtml: (value: string) => value, sendTransactionalEmail: mocks.sendEmail }));

import { POST } from "./route";

const user = { emailVerified: true, id: "admin-1", email: "admin@example.com" };
const invitation = {
  id: "invite-1",
  workspaceId: "workspace-1",
  email: "partner@example.com",
  acceptedAt: null,
  revokedAt: null,
  workspace: { name: "Aanya & Rohan" },
};
const params = Promise.resolve({ workspaceId: "workspace-1", invitationId: "invite-1" });

describe("POST workspace invitation resend", () => {
  beforeEach(() => {
    mocks.getSession.mockResolvedValue({ user });
    mocks.membershipFind.mockResolvedValue({ role: "ADMIN" });
    mocks.invitationFind.mockResolvedValue(invitation);
    mocks.invitationUpdate.mockResolvedValue(invitation);
    mocks.sendEmail.mockResolvedValue(undefined);
  });

  it("requires authentication", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    const response = await POST(new Request("http://localhost:3000"), { params });
    expect(response.status).toBe(401);
  });

  it("allows only an Admin to resend", async () => {
    mocks.membershipFind.mockResolvedValueOnce({ role: "MANAGER" });
    const response = await POST(new Request("http://localhost:3000"), { params });
    expect(response.status).toBe(403);
    expect(mocks.invitationFind).not.toHaveBeenCalled();
  });

  it("returns a useful service error if membership lookup fails", async () => {
    mocks.membershipFind.mockRejectedValueOnce(new Error("database unavailable"));
    const response = await POST(new Request("http://localhost:3000"), { params });
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "MEMBERSHIP_LOOKUP_FAILED" } });
  });

  it("does not resend an accepted or revoked invitation", async () => {
    mocks.invitationFind.mockResolvedValueOnce({ ...invitation, acceptedAt: new Date() });
    const response = await POST(new Request("http://localhost:3000"), { params });
    expect(response.status).toBe(404);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("rotates the token, extends expiry, and sends the invitation", async () => {
    const response = await POST(new Request("http://localhost:3000"), { params });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { status: "sent" } });
    const update = mocks.invitationUpdate.mock.calls[0][0];
    expect(update.where).toEqual({ id: "invite-1" });
    expect(update.data.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(update.data.expiresAt.getTime()).toBeGreaterThan(Date.now() + 6 * 24 * 60 * 60 * 1000);
    expect(mocks.sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "partner@example.com" }));
  });

  it("reports provider failures without losing the retry path", async () => {
    mocks.sendEmail.mockRejectedValueOnce(new Error("SMTP unavailable"));
    const response = await POST(new Request("http://localhost:3000"), { params });
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: "INVITATION_EMAIL_FAILED" } });
  });
});
