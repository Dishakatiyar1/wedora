import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { ensureWeddingWebsite, readWebsiteDraft, youtubeVideoId } from "@/lib/wedding-website";

type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const [draft, events] = await Promise.all([
      readWebsiteDraft(workspaceId),
      prisma.event.findMany({ where: { workspaceId }, select: { id: true, name: true, startsAt: true }, orderBy: { startsAt: "asc" } }),
    ]);
    return NextResponse.json({ data: { slug: draft.slug, timeZone: draft.workspace.timezone, introduction: draft.introduction, showVenue: draft.showVenue, contactText: draft.contactText, livestreamUrl: draft.livestreamUrl, livestreamVisible: draft.livestreamVisible, publishedAt: draft.publishedAt, eventIds: draft.events.map((item) => item.eventId), announcements: draft.announcements, events, canPublish: access.membership.role === "ADMIN" } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Website draft could not be loaded:", error);
    return fail("WEBSITE_UNAVAILABLE", "We couldn't load the wedding website editor. Please try again.", 503);
  }
}

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid website details.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION_ERROR", "Website details are required.", 422);
  const data = body as Record<string, unknown>;
  const introduction = typeof data.introduction === "string" ? data.introduction.trim() : "";
  const contactText = typeof data.contactText === "string" ? data.contactText.trim() : "";
  const livestreamUrl = typeof data.livestreamUrl === "string" ? data.livestreamUrl.trim() : "";
  if (introduction.length > 2000 || contactText.length > 500 || livestreamUrl.length > 500) return fail("VALIDATION_ERROR", "Website text exceeds the allowed length.", 422);
  if (typeof data.showVenue !== "boolean" || typeof data.livestreamVisible !== "boolean") return fail("VALIDATION_ERROR", "Choose website visibility settings.", 422);
  if ((livestreamUrl && !youtubeVideoId(livestreamUrl)) || (data.livestreamVisible && !youtubeVideoId(livestreamUrl))) return fail("INVALID_LIVESTREAM", "Enter a valid YouTube video or live stream URL.", 422);
  if (!Array.isArray(data.eventIds) || data.eventIds.length > 100 || data.eventIds.some((id) => typeof id !== "string" || !id)) return fail("INVALID_EVENTS", "Choose up to 100 events from this wedding.", 422);
  const eventIds = [...new Set(data.eventIds as string[])];
  try {
    const website = await ensureWeddingWebsite(workspaceId);
    const count = await prisma.event.count({ where: { workspaceId, id: { in: eventIds } } });
    if (count !== eventIds.length) return fail("INVALID_EVENTS", "Choose events from this wedding only.", 422);
    await prisma.$transaction([
      prisma.weddingWebsite.update({ where: { id: website.id }, data: { introduction: introduction || null, contactText: contactText || null, livestreamUrl: livestreamUrl || null, livestreamVisible: data.livestreamVisible, showVenue: data.showVenue } }),
      prisma.websiteEvent.deleteMany({ where: { websiteId: website.id } }),
      prisma.websiteEvent.createMany({ data: eventIds.map((eventId) => ({ websiteId: website.id, eventId })), skipDuplicates: true }),
    ]);
    return NextResponse.json({ data: { saved: true } });
  } catch (error) {
    console.error("Website draft could not be saved:", error);
    return fail("WEBSITE_SAVE_FAILED", "We couldn't save the website draft. Please try again.", 503);
  }
}

export const PATCH = withActivity('Website draft updated', originalPATCH);
