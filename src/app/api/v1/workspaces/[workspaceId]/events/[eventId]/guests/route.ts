import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });
type Context = { params: Promise<{ workspaceId: string; eventId: string }> };

async function membership(workspaceId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return { error: fail("UNAUTHENTICATED", "Sign in to manage the event guest list.", 401) };
  try {
    const record = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } }, select: { id: true } });
    if (!record) return { error: fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404) };
    return { ok: true as const };
  } catch (error) {
    console.error("Event guest-list access check failed:", error);
    return { error: fail("ACCESS_CHECK_FAILED", "We couldn't confirm your wedding access. Please try again.", 503) };
  }
}

async function scopedEvent(eventId: string, workspaceId: string) {
  return prisma.event.findFirst({ where: { id: eventId, workspaceId }, select: { id: true } });
}

export async function GET(_request: Request, context: Context) {
  const { workspaceId, eventId } = await context.params;
  const access = await membership(workspaceId);
  if (access.error) return access.error;
  try {
    if (!await scopedEvent(eventId, workspaceId)) return fail("EVENT_NOT_FOUND", "This event is not in the selected wedding.", 404);
    const [guests, assignments] = await Promise.all([
      prisma.guest.findMany({ where: { workspaceId, archivedAt: null }, select: { id: true, fullName: true, partySize: true, group: { select: { id: true, name: true } } }, orderBy: { fullName: "asc" } }),
      prisma.guestEvent.findMany({ where: { eventId, guest: { workspaceId, archivedAt: null } }, select: { guestId: true } }),
    ]);
    const included = new Set(assignments.map((assignment) => assignment.guestId));
    const data = guests.map((guest) => ({ ...guest, included: included.has(guest.id) }));
    return NextResponse.json({ data, meta: { total: data.length, included: data.filter((guest) => guest.included).length } });
  } catch (error) {
    console.error("Event guest list could not be loaded:", error);
    return fail("EVENT_GUESTS_UNAVAILABLE", "We couldn't load this event's guest list. Please try again.", 503);
  }
}
