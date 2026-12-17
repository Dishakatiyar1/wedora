import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), workspaceFind: vi.fn(), guestFindMany: vi.fn(), transaction: vi.fn(), tokenRevoke: vi.fn(), tokenCreate: vi.fn(), deliveryCreate: vi.fn(), deliveryUpdate: vi.fn(), sendEmail: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  weddingWorkspace: { findFirst: mocks.workspaceFind }, guest: { findMany: mocks.guestFindMany },
  invitationDelivery: { update: mocks.deliveryUpdate },
  $transaction: mocks.transaction,
} }));
vi.mock("@/lib/email", () => ({ escapeHtml: (value: string) => value, sendTransactionalEmail: mocks.sendEmail }));

import { POST } from "./route";

const params = Promise.resolve({ workspaceId: "wedding-1" });
const workspace = { id: "wedding-1", name: "Aanya & Rohan", partnerOne: "Aanya", partnerTwo: "Rohan", weddingDate: new Date("2027-11-14T00:00:00Z"), timezone: "Asia/Kolkata", venue: "Samode Palace", city: "Jaipur" };
const guest = { id: "guest-1", fullName: "Aanya Sharma", email: "aanya@example.com" };
function request(body: unknown) { return new Request("http://localhost:3000/api/v1/workspaces/wedding-1/invitations/send", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }

describe("POST workspace guest invitation delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.APP_URL = "http://localhost:3000";
    mocks.getSession.mockResolvedValue({ user: { id: "member-1", emailVerified: true } });
    mocks.workspaceFind.mockResolvedValue(workspace);
    mocks.guestFindMany.mockResolvedValue([guest]);
    mocks.tokenRevoke.mockResolvedValue({ count: 0 });
    mocks.tokenCreate.mockImplementation(async ({ data }: { data: { tokenHash: string; expiresAt: Date } }) => ({ id: "token-1", ...data }));
    mocks.deliveryCreate.mockResolvedValue({ id: "delivery-1" });
    mocks.deliveryUpdate.mockResolvedValue({ id: "delivery-1" });
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => unknown) => operation({
      guestInvitationToken: { updateMany: mocks.tokenRevoke, create: mocks.tokenCreate },
      invitationDelivery: { create: mocks.deliveryCreate },
    }));
    mocks.sendEmail.mockResolvedValue({ providerMessageId: "mail-123" });
  });

  it("requires a signed-in workspace member", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    expect((await POST(request({ guestIds: [guest.id] }), { params })).status).toBe(401);
    mocks.workspaceFind.mockResolvedValueOnce(null);
    expect((await POST(request({ guestIds: [guest.id] }), { params })).status).toBe(404);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it.each([null, {}, { guestIds: [] }, { guestIds: Array.from({ length: 26 }, (_, index) => `guest-${index}`) }, { guestIds: ["guest-1", "guest-1"] }])("rejects an invalid batch %#", async (body) => {
    const response = await POST(request(body), { params });
    expect(response.status).toBe(422);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("sends a personalized email and stores only the token hash", async () => {
    const response = await POST(request({ guestIds: [guest.id] }), { params });
    const result = await response.json();
    const tokenData = mocks.tokenCreate.mock.calls[0][0].data;
    expect(response.status).toBe(200);
    expect(result.data.results).toMatchObject([{ guestId: guest.id, status: "SENT" }]);
    expect(tokenData.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(mocks.tokenRevoke).toHaveBeenCalledWith({ where: { guestId: guest.id, revokedAt: null }, data: { revokedAt: expect.any(Date) } });
    expect(mocks.deliveryCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ guestId: guest.id, tokenId: "token-1", email: guest.email, status: "PENDING" }) });
    expect(mocks.sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: guest.email, subject: expect.stringContaining("Aanya & Rohan"), html: expect.stringContaining("View invitation & RSVP") }));
    expect(mocks.sendEmail.mock.calls[0][0].text).toContain("/guest-invitation/");
    expect(mocks.deliveryUpdate).toHaveBeenCalledWith({ where: { id: "delivery-1" }, data: { status: "SENT", sentAt: expect.any(Date), providerMessageId: "mail-123" } });
  });

  it("skips guests without an email without issuing a token", async () => {
    mocks.guestFindMany.mockResolvedValueOnce([{ ...guest, email: null }]);
    const response = await POST(request({ guestIds: [guest.id] }), { params });
    expect((await response.json()).data.results).toMatchObject([{ guestId: guest.id, status: "SKIPPED" }]);
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("records provider failures so they can be retried", async () => {
    mocks.sendEmail.mockRejectedValueOnce(new Error("SMTP unavailable"));
    const response = await POST(request({ guestIds: [guest.id] }), { params });
    expect((await response.json()).data.results).toMatchObject([{ guestId: guest.id, status: "FAILED" }]);
    expect(mocks.deliveryUpdate).toHaveBeenCalledWith(expect.objectContaining({ data: { status: "FAILED", failureReason: expect.any(String) } }));
  });
});
