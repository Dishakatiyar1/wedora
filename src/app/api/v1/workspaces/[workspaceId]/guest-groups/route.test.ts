import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), membershipFind: vi.fn(), groupCreate: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({ prisma: { membership: { findUnique: mocks.membershipFind }, guestGroup: { create: mocks.groupCreate } } }));

import { POST } from "./route";

const params = Promise.resolve({ workspaceId: "wedding-1" });
function request(body: unknown) {
  return new Request("http://localhost:3000/api/v1/workspaces/wedding-1/guest-groups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

describe("workspace guest groups API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({ user: { id: "user-1", emailVerified: true } });
    mocks.membershipFind.mockResolvedValue({ id: "membership-1" });
    mocks.groupCreate.mockResolvedValue({ id: "group-1", name: "Family" });
  });

  it("requires an authenticated workspace member", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    expect((await POST(request({ name: "Family" }), { params })).status).toBe(401);
    mocks.membershipFind.mockResolvedValueOnce(null);
    expect((await POST(request({ name: "Family" }), { params })).status).toBe(404);
  });

  it.each([null, {}, { name: "  " }, { name: "x".repeat(61) }])("rejects invalid group names", async (body) => {
    const response = await POST(request(body), { params });
    expect(response.status).toBe(422);
    expect(mocks.groupCreate).not.toHaveBeenCalled();
  });

  it("normalizes names and scopes the group to this wedding", async () => {
    const response = await POST(request({ name: "  Bride's   family " }), { params });
    expect(response.status).toBe(201);
    expect(mocks.groupCreate).toHaveBeenCalledWith({ data: { workspaceId: "wedding-1", name: "Bride's family" }, select: { id: true, name: true } });
  });

  it("explains when a group already exists", async () => {
    mocks.groupCreate.mockRejectedValueOnce({ code: "P2002" });
    const response = await POST(request({ name: "Family" }), { params });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: { code: "GROUP_EXISTS" } });
  });
});
