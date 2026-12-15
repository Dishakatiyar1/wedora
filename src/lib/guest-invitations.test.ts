import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { createGuestInvitationToken, hashGuestInvitationToken, isGuestInvitationTokenShape, makeGuestInvitationEmail } from "./guest-invitations";

describe("guest invitation helpers", () => {
  it("generates a high-entropy URL token and returns only a separate hash for storage", () => {
    const { rawToken, tokenHash } = createGuestInvitationToken();
    expect(isGuestInvitationTokenShape(rawToken)).toBe(true);
    expect(tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(tokenHash).toBe(hashGuestInvitationToken(rawToken));
    expect(tokenHash).not.toBe(rawToken);
  });

  it("escapes guest-controlled values in the invitation email", () => {
    const email = makeGuestInvitationEmail({ guestName: "<img src=x>", coupleName: "Aanya & <Rohan>", weddingDate: null, timezone: "Asia/Kolkata", venue: "<script>", city: "Jaipur", url: "https://wedora.example/guest-invitation/secret" });
    expect(email.html).not.toContain("<img src=x>");
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.text).toContain("<img src=x>");
    expect(email.html).toContain("https://wedora.example/guest-invitation/secret");
  });
});
