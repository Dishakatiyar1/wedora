import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { ensureWeddingWebsite } from "@/lib/wedding-website";
import { parseAnnouncement } from "@/lib/website-announcement";

async function originalPOST(request: Request, context: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid announcement details.", 400); }
  const parsed = parseAnnouncement(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the announcement.", 422);
  try {
    const website = await ensureWeddingWebsite(workspaceId);
    const announcement = await prisma.websiteAnnouncement.create({ data: { websiteId: website.id, ...parsed.data } });
    return NextResponse.json({ data: announcement }, { status: 201 });
  } catch (error) {
    console.error("Announcement creation failed:", error);
    return fail("ANNOUNCEMENT_FAILED", "We couldn't save this announcement.", 503);
  }
}

export const POST = withActivity('Announcement created', originalPOST);
