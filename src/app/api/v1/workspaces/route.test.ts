import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  transaction: vi.fn(),
  workspaceCreate: vi.fn(),
  invitationCreate: vi.fn(),
  invitationUpdate: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    weddingWorkspace: { create: mocks.workspaceCreate },
    workspaceInvitation: { create: mocks.invitationCreate, update: mocks.invitationUpdate },
  },
}));
vi.mock("@/lib/email", () => ({ escapeHtml: (value: string) => value, sendTransactionalEmail: mocks.sendEmail }));

import { POST } from "./route";

const user = { emailVerified: true, id: "user-1", email: "creator@example.com", name: "Aanya Sharma" };
const validBody = {
  partnerOne: "Aanya Sharma",
  partnerTwo: "Rohan Mehta",
  weddingDate: "2027-11-14",
  city: "Jaipur",
  venue: "Samode Palace",
  partnerEmail: "rohan@example.com",
};

function makeRequest(body: unknown) {
  return new Request("http://localhost:3000/api/v1/workspaces", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/v1/workspaces", () => {
  beforeEach(() => {
    mocks.getSession.mockResolvedValue({ user });
    mocks.workspaceCreate.mockResolvedValue({ id: "workspace-1", name: "Aanya Sharma & Rohan Mehta" });
    mocks.invitationCreate.mockResolvedValue({ id: "invitation-1" });
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => unknown) => operation({
      weddingWorkspace: { create: mocks.workspaceCreate },
      workspaceInvitation: { create: mocks.invitationCreate },
    }));
    mocks.sendEmail.mockResolvedValue(undefined);
    mocks.invitationUpdate.mockResolvedValue(undefined);
  });

  it("requires a signed-in user", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    const response = await POST(makeRequest(validBody));
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it.each([
    [{ ...validBody, partnerOne: "A" }, "INVALID_PARTNER_NAMES"],
    [{ ...validBody, weddingDate: "2027-02-30" }, "INVALID_WEDDING_DATE"],
    [{ ...validBody, partnerEmail: "not-an-email" }, "INVALID_INVITATION_EMAIL"],
    [{ ...validBody, partnerEmail: user.email }, "SELF_INVITATION"],
    [{ ...validBody, city: "x".repeat(121) }, "LOCATION_TOO_LONG"],
  ])("rejects invalid wedding details", async (body, code) => {
    const response = await POST(makeRequest(body));
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ error: { code } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("creates the wedding, assigns the creator Admin, and sends an Admin invitation", async () => {
    const response = await POST(makeRequest(validBody));
    const result = await response.json();
    const workspaceData = mocks.workspaceCreate.mock.calls[0][0].data;
    const inviteData = mocks.invitationCreate.mock.calls[0][0].data;

    expect(response.status).toBe(201);
    expect(result.data).toMatchObject({ id: "workspace-1", invitation: { id: "invitation-1", status: "sent" } });
    expect(workspaceData).toMatchObject({
      name: "Aanya Sharma & Rohan Mehta",
      partnerOne: "Aanya Sharma",
      partnerTwo: "Rohan Mehta",
      city: "Jaipur",
      venue: "Samode Palace",
      memberships: { create: { userId: user.id, role: "ADMIN" } },
    });
    expect(inviteData).toMatchObject({ workspaceId: "workspace-1", email: "rohan@example.com", role: "ADMIN", invitedById: user.id });
    expect(inviteData.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(mocks.sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "rohan@example.com", subject: expect.stringMatching(/invited to plan/i) }));
    expect(mocks.invitationUpdate).toHaveBeenCalledWith({ where: { id: "invitation-1" }, data: { deliveryStatus: "SENT" } });
  });

  it("keeps the created workspace and reports a retryable email failure", async () => {
    mocks.sendEmail.mockRejectedValueOnce(new Error("SMTP unavailable"));
    const response = await POST(makeRequest(validBody));
    const result = await response.json();
    expect(response.status).toBe(201);
    expect(result.data).toMatchObject({ id: "workspace-1", invitation: { id: "invitation-1", status: "failed" } });
    expect(result.warning.code).toBe("INVITATION_EMAIL_FAILED");
  });
});
