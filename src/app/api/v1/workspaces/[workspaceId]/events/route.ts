import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseEventWriteData } from "@/lib/event-validation";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });
type Context = { params: Promise<{ workspaceId: string }> };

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

export async function GET(_request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await membership(workspaceId);
  if (access.error) return access.error;
  try {
    const [events, totalGuests] = await Promise.all([
      prisma.event.findMany({
        where: { workspaceId },
        include: { guestAssignments: { where: { guest: { archivedAt: null } }, select: { guestId: true } } },
        orderBy: [{ startsAt: "asc" }, { createdAt: "asc" }],
      }),
      prisma.guest.count({ where: { workspaceId, archivedAt: null } }),
    ]);
    return NextResponse.json({ data: events.map(withGuestCount), meta: { totalGuests } });
  } catch (error) {
    console.error("Wedding events could not be loaded:", error);
    return fail("EVENTS_UNAVAILABLE", "We couldn't load your wedding events. Refresh to try again.", 503);
  }
}

async function originalPOST(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await membership(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send event details as valid JSON.", 400); }
  const parsed = parseEventWriteData(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the event details and try again.", 422);
  const input = parsed.data;
  if (!input.name || !input.startsAt) return fail("VALIDATION_ERROR", "Event name and start date and time are required.", 422);

  try {
    const created = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({ data: { workspaceId, name: input.name!, startsAt: input.startsAt!, description: input.description, endsAt: input.endsAt, venue: input.venue, location: input.location, instructions: input.instructions } });
      const guests = await tx.guest.findMany({ where: { workspaceId, archivedAt: null }, select: { id: true } });
      if (guests.length) {
        await tx.guestEvent.createMany({ data: guests.map((guest) => ({ eventId: event.id, guestId: guest.id })), skipDuplicates: true });
      }
      return { event, guestCount: guests.length };
    });
    return NextResponse.json({ data: { ...created.event, guestCount: created.guestCount } }, { status: 201 });
  } catch (error) {
    console.error("Wedding event creation failed:", error);
    return fail("EVENT_CREATE_FAILED", "We couldn't create this event. Please try again.", 503);
  }
}

export const POST = withActivity('Event created', originalPOST);
