import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });
type Context = { params: Promise<{ workspaceId: string; eventId: string; guestId: string }> };

async function authorize(workspaceId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return fail("UNAUTHENTICATED", "Sign in to manage the event guest list.", 401);
  try {
    const member = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } }, select: { id: true } });
    return member ? null : fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404);
  } catch (error) {
    console.error("Event guest-list access check failed:", error);
    return fail("ACCESS_CHECK_FAILED", "We couldn't confirm your wedding access. Please try again.", 503);
  }
}

async function originalPUT(_request: Request, context: Context) {
  const { workspaceId, eventId, guestId } = await context.params;
  const authorizationError = await authorize(workspaceId);
  if (authorizationError) return authorizationError;
  try {
    const [event, guest] = await Promise.all([
      prisma.event.findFirst({ where: { id: eventId, workspaceId }, select: { id: true } }),
      prisma.guest.findFirst({ where: { id: guestId, workspaceId, archivedAt: null }, select: { id: true } }),
    ]);
    if (!event) return fail("EVENT_NOT_FOUND", "This event is not in the selected wedding.", 404);
    if (!guest) return fail("GUEST_NOT_FOUND", "This guest is not in the active list for this wedding.", 404);
    await prisma.guestEvent.upsert({ where: { eventId_guestId: { eventId, guestId } }, create: { eventId, guestId }, update: {} });
    return NextResponse.json({ data: { eventId, guestId, included: true } });
  } catch (error) {
    console.error("Event guest inclusion failed:", error);
    return fail("EVENT_GUEST_UPDATE_FAILED", "We couldn't include this guest in the event. Please try again.", 503);
  }
}

async function originalDELETE(_request: Request, context: Context) {
  const { workspaceId, eventId, guestId } = await context.params;
  const authorizationError = await authorize(workspaceId);
  if (authorizationError) return authorizationError;
  try {
    const event = await prisma.event.findFirst({ where: { id: eventId, workspaceId }, select: { id: true } });
    if (!event) return fail("EVENT_NOT_FOUND", "This event is not in the selected wedding.", 404);
    await prisma.guestEvent.deleteMany({ where: { eventId, guestId, guest: { workspaceId } } });
    return NextResponse.json({ data: { eventId, guestId, included: false } });
  } catch (error) {
    console.error("Event guest exclusion failed:", error);
    return fail("EVENT_GUEST_UPDATE_FAILED", "We couldn't remove this guest from the event. Please try again.", 503);
  }
}

export const PUT = withActivity('Guest added to event', originalPUT);
export const DELETE = withActivity('Guest removed from event', originalDELETE);
