import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { GuestSide, RSVPStatus } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });
const sides = new Set(Object.values(GuestSide));

async function getMembership(workspaceId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return { error: fail("UNAUTHENTICATED", "Sign in to manage this guest list.", 401) };
  let membership;
  try { membership = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } } }); }
  catch (error) { console.error("Guest list membership check failed:", error); return { error: fail("ACCESS_CHECK_FAILED", "We couldn't confirm your wedding access. Please try again.", 503) }; }
  if (!membership) return { error: fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404) };
  return { membership };
}

type Context = { params: Promise<{ workspaceId: string }> };
export async function GET(_request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getMembership(workspaceId);
  if (access.error) return access.error;
  try {
    const [guests, groups] = await Promise.all([
      prisma.guest.findMany({ where: { workspaceId, archivedAt: null }, include: { group: { select: { id: true, name: true } }, rsvp: { select: { status: true, additionalGuestCount: true } }, invitationDeliveries: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true, email: true, createdAt: true, sentAt: true, failureReason: true } } }, orderBy: { fullName: "asc" } }),
      prisma.guestGroup.findMany({ where: { workspaceId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    ]);
    return NextResponse.json({ data: { guests, groups } });
  } catch (error) {
    console.error("Guest directory load failed:", error);
    return fail("GUESTS_UNAVAILABLE", "We couldn't load the guest list. Refresh to try again.", 503);
  }
}

async function originalPOST(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getMembership(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send guest details as valid JSON.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION_ERROR", "Guest details are required.", 400);
  const data = body as Record<string, unknown>;
  const fullName = typeof data.fullName === "string" ? data.fullName.trim().replace(/\s+/g, " ") : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const notes = typeof data.notes === "string" ? data.notes.trim() : "";
  if (data.side !== undefined && (typeof data.side !== "string" || !sides.has(data.side as GuestSide))) return fail("INVALID_SIDE", "Choose a valid wedding side.", 422);
  const side = typeof data.side === "string" ? data.side as GuestSide : GuestSide.UNASSIGNED;
  const partySize = Number(data.partySize ?? 1);
  const groupId = typeof data.groupId === "string" && data.groupId ? data.groupId : null;
  if (!fullName || fullName.length > 120) return fail("INVALID_NAME", "Enter a guest name (up to 120 characters).", 422);
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) return fail("INVALID_EMAIL", "Enter a valid email address or leave it blank.", 422);
  if (phone.length > 32 || notes.length > 1000) return fail("FIELD_TOO_LONG", "Phone must be 32 characters or fewer and notes 1,000 characters or fewer.", 422);
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) return fail("INVALID_PARTY_SIZE", "Party size must be between 1 and 20.", 422);
  try {
    if (groupId && !await prisma.guestGroup.findFirst({ where: { id: groupId, workspaceId }, select: { id: true } })) return fail("INVALID_GROUP", "Choose a guest group from this wedding.", 422);
    const guest = await prisma.$transaction(async (tx) => {
      const created = await tx.guest.create({ data: { workspaceId, groupId, fullName, email: email || null, phone: phone || null, notes: notes || null, side, partySize } });
      await tx.rSVP.create({ data: { guestId: created.id, status: RSVPStatus.PENDING } });
      const events = await tx.event.findMany({ where: { workspaceId }, select: { id: true } });
      if (events.length) await tx.guestEvent.createMany({ data: events.map((event) => ({ eventId: event.id, guestId: created.id })), skipDuplicates: true });
      return tx.guest.findUniqueOrThrow({ where: { id: created.id }, include: { group: { select: { id: true, name: true } }, rsvp: { select: { status: true, additionalGuestCount: true } }, invitationDeliveries: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true, email: true, createdAt: true, sentAt: true, failureReason: true } } } });
    });
    return NextResponse.json({ data: guest }, { status: 201 });
  } catch (error) {
    console.error("Guest creation failed:", error);
    return fail("GUEST_CREATE_FAILED", "We couldn't save this guest. Please try again.", 503);
  }
}

export const POST = withActivity('Guest added', originalPOST);
