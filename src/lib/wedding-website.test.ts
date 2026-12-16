import { describe, expect, it, vi } from "vitest";
import { publishedWeddingContent, websitePublicContent, youtubeVideoId } from "./wedding-website";

vi.mock("@/lib/prisma", () => ({
  prisma: { weddingWebsite: { findUnique: vi.fn() } },
}));

describe("wedding website", () => {
  it("accepts YouTube video links and rejects unrelated hosts", () => {
    expect(youtubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeVideoId("https://www.youtube.com/live/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeVideoId("https://youtube.com.example.org/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeVideoId("javascript:alert(1)")).toBeNull();
  });

  it("only exposes explicitly selected public fields", () => {
    const draft = {
      workspace: { name: "Wedding", partnerOne: "Mira", partnerTwo: "Kabir", weddingDate: new Date("2027-01-28T00:00:00Z"), timezone: "Asia/Kolkata", venue: "Hall", city: "Jaipur", privateEmail: "private@example.com" },
      showVenue: false, introduction: "Welcome", contactText: null, livestreamVisible: false,
      livestreamUrl: "https://youtu.be/dQw4w9WgXcQ",
      events: [{ event: { id: "event", name: "Ceremony", startsAt: new Date("2027-01-28T10:00:00Z"), endsAt: null, venue: "Hall", location: "Jaipur", description: null, privateNotes: "Secret" } }],
      announcements: [{ id: "a", title: "Arrival", body: "Come early", visible: true }, { id: "b", title: "Private", body: "Draft", visible: false }],
    } as unknown as Parameters<typeof websitePublicContent>[0];
    const content = websitePublicContent(draft);
    expect(content.couple).toBe("Mira & Kabir");
    expect(content.venue).toBeNull();
    expect(content.events[0].venue).toBeNull();
    expect(content.announcements).toHaveLength(1);
    expect(content.youtubeId).toBeNull();
    expect(JSON.stringify(content)).not.toMatch(/private@example|Secret|Private/);
  });

  it("rejects malformed public slugs without querying the database", async () => {
    await expect(publishedWeddingContent("../private")).resolves.toBeNull();
  });
});
