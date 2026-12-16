import { NextResponse } from "next/server";
import { publishedWeddingContent } from "@/lib/wedding-website";
import { fail } from "@/lib/planning-access";

export async function GET(_request: Request, context: { params: Promise<{ slug: string; section: string }> }) {
  const { slug, section } = await context.params;
  if (!["events", "announcements", "livestream"].includes(section)) return fail("SECTION_NOT_FOUND", "This section is unavailable.", 404);
  try {
    const content = await publishedWeddingContent(slug);
    if (!content) return fail("WEBSITE_NOT_FOUND", "This wedding website is unavailable.", 404);
    const data = section === "events" ? content.events : section === "announcements" ? content.announcements : content.youtubeId ? { youtubeId: content.youtubeId } : null;
    return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public wedding section unavailable:", error);
    return fail("WEBSITE_UNAVAILABLE", "This wedding website is temporarily unavailable.", 503);
  }
}
