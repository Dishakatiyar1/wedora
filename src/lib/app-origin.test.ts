import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicAppOrigin, teamInvitationUrl } from "./app-origin";

afterEach(() => vi.unstubAllEnvs());

describe("public application links", () => {
  it("uses the configured origin even when the request host differs", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", "https://thewedora.in");
    const origin = getPublicAppOrigin("https://untrusted.example/api");
    expect(origin).toBe("https://thewedora.in");
    expect(teamInvitationUrl(origin!, "a+b")).toBe("https://thewedora.in/invitations/accept?token=a%2Bb");
  });

  it("requires a secure configured origin in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", "");
    expect(getPublicAppOrigin("https://untrusted.example")).toBeNull();
    vi.stubEnv("APP_URL", "http://thewedora.in");
    expect(getPublicAppOrigin()).toBeNull();
    vi.stubEnv("APP_URL", "https://user:password@thewedora.in");
    expect(getPublicAppOrigin()).toBeNull();
  });

  it("allows loopback development URLs", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("APP_URL", "");
    expect(getPublicAppOrigin("http://127.0.0.1:3100/api")).toBe("http://127.0.0.1:3100");
    expect(getPublicAppOrigin("https://untrusted.example/api")).toBe("http://localhost:3000");
  });
});
