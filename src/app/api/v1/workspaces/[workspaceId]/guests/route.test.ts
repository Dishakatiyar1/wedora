import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(), membershipFind: vi.fn(), guestFindMany: vi.fn(), groupFindMany: vi.fn(),
  groupFind: vi.fn(), guestCreate: vi.fn(), guestFind: vi.fn(), guestUpdate: vi.fn(), rsvpCreate: vi.fn(), transaction: vi.fn(),
  eventFind: vi.fn(), assignmentCreate: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  membership: { findUnique: mocks.membershipFind },
  guest: { findMany: mocks.guestFindMany, create: mocks.guestCreate, findUniqueOrThrow: mocks.guestFind, findFirst: mocks.guestFind, update: mocks.guestUpdate },
  guestGroup: { findMany: mocks.groupFindMany, findFirst: mocks.groupFind },
  rSVP: { create: mocks.rsvpCreate },
  $transaction: mocks.transaction,
} }));

import { GET, POST } from "./route";
import { PATCH } from "./[guestId]/route";

const user = { emailVerified: true, id: "user-1", email: "planner@example.com" };
const params = Promise.resolve({ workspaceId: "wedding-1" });
const guestParams = Promise.resolve({ workspaceId: "wedding-1", guestId: "guest-1" });
const savedGuest = { id: "guest-1", fullName: "Aanya Sharma", email: null, phone: null, side: "UNASSIGNED", partySize: 1, notes: null, group: null, rsvp: { status: "PENDING", additionalGuestCount: 0 } };

function request(method: string, body?: string | unknown) {
  return new Request("http://localhost:3000/api/v1/workspaces/wedding-1/guests", {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
}

describe("workspace guest directory API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ user });
    mocks.membershipFind.mockResolvedValue({ id: "membership-1", role: "ADMIN" });
    mocks.guestFindMany.mockResolvedValue([savedGuest]);
    mocks.groupFindMany.mockResolvedValue([{ id: "group-1", name: "Family" }]);
    mocks.groupFind.mockResolvedValue({ id: "group-1" });
    mocks.guestCreate.mockResolvedValue({ id: "guest-1" });
    mocks.guestFind.mockResolvedValue(savedGuest);
    mocks.guestUpdate.mockResolvedValue(savedGuest);
    mocks.rsvpCreate.mockResolvedValue({ id: "rsvp-1" });
    mocks.eventFind.mockResolvedValue([{ id: "event-1" }]);
    mocks.assignmentCreate.mockResolvedValue({ count: 1 });
    mocks.transaction.mockImplementation(async (action: (tx: unknown) => unknown) => action({
      guest: { create: mocks.guestCreate, findUniqueOrThrow: mocks.guestFind },
      rSVP: { create: mocks.rsvpCreate },
      event: { findMany: mocks.eventFind },
      guestEvent: { createMany: mocks.assignmentCreate },
    }));
  });

  it("requires authentication and hides workspaces outside the user's membership", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    expect((await GET(request("GET"), { params })).status).toBe(401);
    mocks.membershipFind.mockResolvedValueOnce(null);
    expect((await GET(request("GET"), { params })).status).toBe(404);
    expect(mocks.guestFindMany).not.toHaveBeenCalled();
  });

  it("loads only active guests and groups scoped to the requested workspace", async () => {
    const response = await GET(request("GET"), { params });
    expect(response.status).toBe(200);
    expect(mocks.guestFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { workspaceId: "wedding-1", archivedAt: null } }));
    expect(mocks.groupFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { workspaceId: "wedding-1" } }));
    expect(await response.json()).toMatchObject({ data: { guests: [savedGuest], groups: [{ id: "group-1" }] } });
  });

  it.each([
    ["null", 400, "VALIDATION_ERROR"],
    [{ fullName: "   " }, 422, "INVALID_NAME"],
    [{ fullName: "Aanya", email: "bad-address" }, 422, "INVALID_EMAIL"],
    [{ fullName: "Aanya", partySize: 21 }, 422, "INVALID_PARTY_SIZE"],
    [{ fullName: "Aanya", side: "UNKNOWN" }, 422, "INVALID_SIDE"],
  ])("rejects malformed guest data %#", async (body, status, code) => {
    const response = await POST(request("POST", body), { params });
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ error: { code } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("creates a guest with optional contact details and a pending RSVP in one transaction", async () => {
    const response = await POST(request("POST", { fullName: " Aanya   Sharma ", side: "BRIDE", partySize: 2, groupId: "group-1" }), { params });
    expect(response.status).toBe(201);
    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.guestCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({
      workspaceId: "wedding-1", fullName: "Aanya Sharma", email: null, phone: null, side: "BRIDE", partySize: 2, groupId: "group-1",
    }) }));
    expect(mocks.rsvpCreate).toHaveBeenCalledWith({ data: { guestId: "guest-1", status: "PENDING" } });
    expect(mocks.assignmentCreate).toHaveBeenCalledWith({ data: [{ eventId: "event-1", guestId: "guest-1" }], skipDuplicates: true });
  });

  it("rejects a guest group belonging to a different workspace", async () => {
    mocks.groupFind.mockResolvedValueOnce(null);
    const response = await POST(request("POST", { fullName: "Aanya Sharma", groupId: "other-workspace-group" }), { params });
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_GROUP" } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("updates a guest and preserves the workspace scope", async () => {
    const response = await PATCH(request("PATCH", { fullName: "Aanya S.", side: "BOTH", partySize: 3 }), { params: guestParams });
    expect(response.status).toBe(200);
    expect(mocks.guestFind).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "guest-1", workspaceId: "wedding-1", archivedAt: null } }));
    expect(mocks.guestUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "guest-1" }, data: expect.objectContaining({ fullName: "Aanya S.", partySize: 3, side: "BOTH" }) }));
  });

  it("archives rather than hard-deleting a guest", async () => {
    const response = await PATCH(request("PATCH", { action: "archive" }), { params: guestParams });
    expect(response.status).toBe(200);
    expect(mocks.guestUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "guest-1" }, data: { archivedAt: expect.any(Date) } }));
  });
});
