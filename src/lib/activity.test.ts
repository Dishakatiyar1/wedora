// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ session: vi.fn(), create: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.session } } }));
vi.mock("@/lib/prisma", () => ({ prisma: { activityLog: { create: mocks.create } } }));
import { withActivity } from "./activity";

describe("workspace activity", () => {
  it("stores only the fixed action, actor and record reference", async () => {
    mocks.session.mockResolvedValue({ user: { id: "user", name: "Mira", emailVerified: true } });
    const handler = withActivity("Guest added", async () => Response.json({ data: { id: "guest", secret: "private" } }));
    await handler(new Request("http://localhost", { method: "POST", body: "secret" }), { params: Promise.resolve({ workspaceId: "w" }) });
    expect(mocks.create).toHaveBeenCalledWith({ data: { workspaceId: "w", actorId: "user", actorName: "Mira", action: "Guest added", referenceId: "guest" } });
  });
  it("does not record failed requests", async () => {
    mocks.create.mockClear();
    const handler = withActivity("Guest added", async () => new Response(null, { status: 403 }));
    await handler(new Request("http://localhost"), { params: Promise.resolve({ workspaceId: "w" }) });
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
