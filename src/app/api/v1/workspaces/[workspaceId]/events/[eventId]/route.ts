import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseEventWriteData } from "@/lib/event-validation";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });
type Context = { params: Promise<{ workspaceId: string; eventId: string }> };

async function membership(workspaceId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return { error: fail("UNAUTHENTICATED", "Sign in to manage wedding events.", 401) };
  try {
    const record = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } }, select: { id: true } });
    if (!record) return { error: fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404) };
    return { ok: true as const };
  } catch (error) {
    console.error("Event access check failed:", error);
    return { error: fail("ACCESS_CHECK_FAILED", "We couldn't confirm your wedding access. Please try again.", 503) };
  }
}

function withGuestCount<T extends { guestAssignments: unknown[] }>(event: T) {
  const { guestAssignments, ...data } = event;
  return { ...data, guestCount: guestAssignments.length };
}

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId, eventId } = await context.params;
  const access = await membership(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send event details as valid JSON.", 400); }
  const parsed = parseEventWriteData(body, true);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the event details and try again.", 422);

  try {
    const existing = await prisma.event.findFirst({ where: { id: eventId, workspaceId }, select: { id: true, startsAt: true, endsAt: true } });
    if (!existing) return fail("EVENT_NOT_FOUND", "This event is not in the selected wedding.", 404);
    const startsAt = parsed.data.startsAt ?? existing.startsAt;
    const endsAt = parsed.data.endsAt === undefined ? existing.endsAt : parsed.data.endsAt;
    if (endsAt && endsAt <= startsAt) return fail("INVALID_EVENT_TIME_RANGE", "The end time must be after the start time.", 422);
    const updated = await prisma.event.update({
      where: { id: eventId },
      data: parsed.data,
      include: { guestAssignments: { where: { guest: { archivedAt: null } }, select: { guestId: true } } },
    });
    return NextResponse.json({ data: withGuestCount(updated) });
  } catch (error) {
    console.error("Wedding event update failed:", error);
    return fail("EVENT_UPDATE_FAILED", "We couldn't save this event. Please try again.", 503);
  }
}

async function originalDELETE(_request: Request, context: Context) {
  const { workspaceId, eventId } = await context.params;
  const access = await membership(workspaceId);
  if (access.error) return access.error;
  try {
    const result = await prisma.event.deleteMany({ where: { id: eventId, workspaceId } });
    if (!result.count) return fail("EVENT_NOT_FOUND", "This event is not in the selected wedding.", 404);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Wedding event deletion failed:", error);
    return fail("EVENT_DELETE_FAILED", "We couldn't delete this event. Please try again.", 503);
  }
}

export const PATCH = withActivity('Event updated', originalPATCH);
export const DELETE = withActivity('Event deleted', originalDELETE);
