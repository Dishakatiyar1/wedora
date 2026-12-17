import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  invitationFind: vi.fn(),
  transaction: vi.fn(),
  claimInvitation: vi.fn(),
  membershipFind: vi.fn(),
  membershipCreate: vi.fn(),
  membershipUpdate: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    workspaceInvitation: { findUnique: mocks.invitationFind },
    $transaction: mocks.transaction,
  },
}));

import { GET, POST } from "./route";

const token = "0123456789abcdef0123456789abcdef";
const session = { user: { id: "partner-1", email: "partner@example.com", emailVerified: true } };
const invitation = {
  id: "invite-1",
  workspaceId: "workspace-1",
  email: "partner@example.com",
  role: "ADMIN",
  acceptedAt: null,
  revokedAt: null,
  expiresAt: new Date(Date.now() + 60_000),
};

function makeRequest(value: unknown = { token }) {
  return new Request("http://localhost:3000/api/v1/invitations/accept", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof value === "string" ? value : JSON.stringify(value),
  });
}

describe("POST /api/v1/invitations/accept", () => {
  beforeEach(() => {
    mocks.getSession.mockResolvedValue(session);
    mocks.invitationFind.mockResolvedValue(invitation);
    mocks.claimInvitation.mockResolvedValue({ count: 1 });
    mocks.membershipFind.mockResolvedValue(null);
    mocks.membershipCreate.mockResolvedValue({ id: "membership-1" });
    mocks.membershipUpdate.mockResolvedValue({ id: "membership-1" });
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => unknown) => operation({
      workspaceInvitation: { updateMany: mocks.claimInvitation },
      membership: {
        findUnique: mocks.membershipFind,
        create: mocks.membershipCreate,
        update: mocks.membershipUpdate,
      },
    }));
  });

  it("requires authentication", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    const response = await POST(makeRequest());
    expect(response.status).toBe(401);
    expect(mocks.invitationFind).not.toHaveBeenCalled();
  });

  it("rejects malformed tokens", async () => {
    const response = await POST(makeRequest({ token: "short" }));
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_INVITATION" } });
  });

  it("does not grant access to an unverified email", async () => {
    mocks.getSession.mockResolvedValueOnce({ user: { ...session.user, emailVerified: false } });
    const response = await POST(makeRequest());
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: { code: "EMAIL_NOT_VERIFIED" } });
    expect(mocks.invitationFind).not.toHaveBeenCalled();
  });

  it("only lets the invited email accept", async () => {
    mocks.getSession.mockResolvedValueOnce({ user: { id: "wrong-user", email: "other@example.com", emailVerified: true } });
    const response = await POST(makeRequest());
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: { code: "INVITATION_EMAIL_MISMATCH" } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("atomically claims the invitation and grants the invited role", async () => {
    const response = await POST(makeRequest());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { status: "accepted", workspaceId: "workspace-1" } });
    expect(mocks.claimInvitation).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "invite-1", acceptedAt: null, revokedAt: null, expiresAt: { gt: expect.any(Date) } },
    }));
    expect(mocks.membershipCreate).toHaveBeenCalledWith({
      data: { workspaceId: "workspace-1", userId: "partner-1", role: "ADMIN" },
    });
    expect(mocks.membershipUpdate).not.toHaveBeenCalled();
  });

  it("promotes an existing Manager when accepting an Admin invitation", async () => {
    mocks.membershipFind.mockResolvedValueOnce({ id: "membership-1", role: "MANAGER" });
    const response = await POST(makeRequest());
    expect(response.status).toBe(200);
    expect(mocks.membershipCreate).not.toHaveBeenCalled();
    expect(mocks.membershipUpdate).toHaveBeenCalledWith({ where: { id: "membership-1" }, data: { role: "ADMIN" } });
  });

  it("rejects expired, revoked, or previously accepted invitations", async () => {
    mocks.invitationFind.mockResolvedValueOnce({ ...invitation, expiresAt: new Date(Date.now() - 1) });
    const response = await POST(makeRequest());
    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({ error: { code: "INVITATION_UNAVAILABLE" } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/invitations/accept", () => {
  it("rejects malformed tokens without a database lookup", async () => {
    const response = await GET(new Request("http://localhost:3000/api/v1/invitations/accept?token=short"));
    expect(response.status).toBe(404);
  });

  it("returns only the invitation details needed by the accept screen", async () => {
    mocks.invitationFind.mockResolvedValueOnce({ ...invitation, workspace: { name: "Aanya & Rohan" } });
    const response = await GET(new Request(`http://localhost:3000/api/v1/invitations/accept?token=${token}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { email: "partner@example.com", weddingName: "Aanya & Rohan", role: "ADMIN" } });
  });

  it("returns a safe unavailable response when invite lookup fails", async () => {
    mocks.invitationFind.mockRejectedValueOnce(new Error("database unavailable"));
    const response = await GET(new Request(`http://localhost:3000/api/v1/invitations/accept?token=${token}`));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "INVITATION_LOOKUP_FAILED" } });
  });
});
