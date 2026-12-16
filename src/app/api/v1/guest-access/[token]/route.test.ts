import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findActive: vi.fn(), transaction: vi.fn(), rsvpUpsert: vi.fn(), tokenUpdate: vi.fn(), activityCreate: vi.fn() }));
vi.mock("@/lib/guest-invitations", () => ({ findActiveGuestInvitation: mocks.findActive }));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));

import { GET } from "./route";
import { PUT } from "./rsvp/route";

const params = Promise.resolve({ token: "A".repeat(43) });
const active = { id: "token-1", guest: { id: "guest-1", workspaceId: "workspace-1", fullName: "Aanya Sharma", partySize: 3, rsvp: null, workspace: { name: "Aanya & Rohan", partnerOne: "Aanya", partnerTwo: "Rohan", weddingDate: new Date("2027-11-14T00:00:00Z"), timezone: "Asia/Kolkata", venue: "Samode Palace", city: "Jaipur" } } };
function request(method: string, body?: unknown) { return new Request("http://localhost:3000/api/v1/guest-access/token/rsvp", { method, headers: { "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); }

describe("personal guest invitation and RSVP", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findActive.mockResolvedValue(active);
    mocks.rsvpUpsert.mockResolvedValue({ status: "ACCEPTED", additionalGuestCount: 1, message: null, respondedAt: new Date("2026-12-15T00:00:00Z") });
    mocks.tokenUpdate.mockResolvedValue({ id: "token-1" });
    mocks.transaction.mockImplementation(async (operation: (tx: unknown) => unknown) => operation({ rSVP: { upsert: mocks.rsvpUpsert }, guestInvitationToken: { update: mocks.tokenUpdate }, activityLog: { create: mocks.activityCreate } }));
  });

  it("returns only the personal invitation details and disables caching", async () => {
    const response = await GET(request("GET"), { params });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(result.data).toMatchObject({ guestName: "Aanya Sharma", coupleName: "Aanya & Rohan", partySize: 3, city: "Jaipur" });
    expect(result.data.email).toBeUndefined();
    expect(result.data.notes).toBeUndefined();
  });

  it("does not reveal or accept an expired/revoked invitation", async () => {
    mocks.findActive.mockResolvedValueOnce(null);
    const read = await GET(request("GET"), { params });
    expect(read.status).toBe(404);
    mocks.findActive.mockResolvedValueOnce(null);
    const update = await PUT(request("PUT", { status: "ACCEPTED" }), { params });
    expect(update.status).toBe(404);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: "MAYBE" }, "INVALID_RSVP"],
    [{ status: "ACCEPTED", additionalGuestCount: 3 }, "INVALID_PARTY_SIZE"],
    [{ status: "DECLINED", additionalGuestCount: 1 }, "INVALID_PARTY_SIZE"],
    [{ status: "ACCEPTED", message: "x".repeat(301) }, "MESSAGE_TOO_LONG"],
    [{ status: "ACCEPTED", additionalGuestCount: "1" }, "INVALID_PARTY_SIZE"],
  ])("validates RSVP responses %#", async (body, code) => {
    const response = await PUT(request("PUT", body), { params });
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ error: { code } });
    expect(mocks.rsvpUpsert).not.toHaveBeenCalled();
  });

  it("saves an accepted response and supports changing it later", async () => {
    const response = await PUT(request("PUT", { status: "ACCEPTED", additionalGuestCount: 1, message: "Looking forward to it." }), { params });
    expect(response.status).toBe(200);
    expect(mocks.rsvpUpsert).toHaveBeenCalledWith(expect.objectContaining({ where: { guestId: "guest-1" }, update: expect.objectContaining({ status: "ACCEPTED", additionalGuestCount: 1, message: "Looking forward to it." }) }));
    expect(mocks.tokenUpdate).toHaveBeenCalledWith({ where: { id: "token-1" }, data: { lastUsedAt: expect.any(Date) } });
  });
});
