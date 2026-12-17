import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ session: vi.fn(), membership: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.session } } }));
vi.mock("@/lib/prisma", () => ({ prisma: { membership: { findUnique: mocks.membership } } }));

import { getPlanningAccess } from "./planning-access";

describe("planning access", () => {
  beforeEach(() => {
    mocks.session.mockResolvedValue({ user: { id: "user-1", emailVerified: true } });
    mocks.membership.mockResolvedValue({ id: "member-1", role: "MANAGER", userId: "user-1" });
  });

  it.each([null, { user: { id: "user-1", emailVerified: false } }])("rejects a missing or unverified session", async (session) => {
    mocks.session.mockResolvedValueOnce(session);
    const result = await getPlanningAccess("wedding-1");
    expect(result.error?.status).toBe(401);
    expect(mocks.membership).not.toHaveBeenCalled();
  });

  it("checks membership for the requested wedding and current user", async () => {
    const result = await getPlanningAccess("wedding-1");
    expect(mocks.membership).toHaveBeenCalledWith(expect.objectContaining({
      where: { workspaceId_userId: { workspaceId: "wedding-1", userId: "user-1" } },
    }));
    expect(result).toMatchObject({ userId: "user-1", membership: { role: "MANAGER" } });
  });

  it("hides weddings without membership", async () => {
    mocks.membership.mockResolvedValueOnce(null);
    expect((await getPlanningAccess("other-wedding")).error?.status).toBe(404);
  });

  it("fails closed if membership cannot be checked", async () => {
    mocks.membership.mockRejectedValueOnce(new Error("database unavailable"));
    expect((await getPlanningAccess("wedding-1")).error?.status).toBe(503);
  });
});
