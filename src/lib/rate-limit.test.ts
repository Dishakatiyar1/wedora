import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { $queryRaw: mocks.query } }));
import { takeRateLimit } from "./rate-limit";

afterEach(() => vi.unstubAllEnvs());

describe("shared rate limits", () => {
  it("stores a scoped keyed hash instead of the identity", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-".repeat(4));
    mocks.query.mockResolvedValueOnce([{ count: 1 }]);
    expect(await takeRateLimit("reset-email", "private@example.com", 3, 900)).toBe(true);
    const values = mocks.query.mock.calls[0].slice(1) as unknown[];
    expect(values).not.toContain("private@example.com");
    expect(values).toContainEqual(expect.stringMatching(/^wedora:reset-email:[a-f0-9]{64}$/));
    expect(mocks.query.mock.calls[0][0].join("")).toContain("ON CONFLICT");
  });

  it("rejects exhausted buckets and fails closed without a secret", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-".repeat(4));
    mocks.query.mockResolvedValueOnce([]);
    expect(await takeRateLimit("reset-ip", "127.0.0.1", 6, 600)).toBe(false);
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    await expect(takeRateLimit("reset-ip", "127.0.0.1", 6, 600)).rejects.toThrow(/secret/);
  });
});
