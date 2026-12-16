import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseAnnouncement } from "@/lib/website-announcement";

type Context = { params: Promise<{ workspaceId: string; id: string }> };

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId, id } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid announcement details.", 400); }
  const parsed = parseAnnouncement(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the announcement.", 422);
  try {
    const result = await prisma.websiteAnnouncement.updateMany({ where: { id, website: { workspaceId } }, data: parsed.data });
    if (!result.count) return fail("ANNOUNCEMENT_NOT_FOUND", "Announcement not found.", 404);
    return NextResponse.json({ data: { saved: true } });
  } catch (error) {
    console.error("Announcement update failed:", error);
    return fail("ANNOUNCEMENT_FAILED", "We couldn't save this announcement.", 503);
  }
}

async function originalDELETE(_request: Request, context: Context) {
  const { workspaceId, id } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const result = await prisma.websiteAnnouncement.deleteMany({ where: { id, website: { workspaceId } } });
    if (!result.count) return fail("ANNOUNCEMENT_NOT_FOUND", "Announcement not found.", 404);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Announcement removal failed:", error);
    return fail("ANNOUNCEMENT_FAILED", "We couldn't remove this announcement.", 503);
  }
}

export const PATCH = withActivity('Announcement updated', originalPATCH);
export const DELETE = withActivity('Announcement deleted', originalDELETE);
