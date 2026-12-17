import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { GuestSide } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });
type Context = { params: Promise<{ workspaceId: string; guestId: string }> };
async function originalPATCH(request: Request, context: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return fail("UNAUTHENTICATED", "Sign in to edit this guest.", 401);
  const { workspaceId, guestId } = await context.params;
  let membership;
  try { membership = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } }, select: { id: true } }); }
  catch (error) { console.error("Guest edit membership check failed:", error); return fail("ACCESS_CHECK_FAILED", "We couldn't confirm your wedding access. Please try again.", 503); }
  if (!membership) return fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404);
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send guest details as valid JSON.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION_ERROR", "Guest details are required.", 400);
  const data = body as Record<string, unknown>;
  let guest;
  try { guest = await prisma.guest.findFirst({ where: { id: guestId, workspaceId, archivedAt: null }, select: { id: true } }); }
  catch (error) { console.error("Guest lookup failed:", error); return fail("GUEST_LOOKUP_FAILED", "We couldn't load this guest. Please try again.", 503); }
  if (!guest) return fail("GUEST_NOT_FOUND", "This guest is no longer in the active list.", 404);
  if (data.action === "archive") {
    try { await prisma.guest.update({ where: { id: guestId }, data: { archivedAt: new Date() } }); }
    catch (error) { console.error("Guest archive failed:", error); return fail("GUEST_ARCHIVE_FAILED", "We couldn't remove this guest. Please try again.", 503); }
    return NextResponse.json({ data: { id: guestId, archived: true } });
  }
  const fullName = typeof data.fullName === "string" ? data.fullName.trim().replace(/\s+/g, " ") : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const notes = typeof data.notes === "string" ? data.notes.trim() : "";
  if (data.side !== undefined && (typeof data.side !== "string" || !Object.values(GuestSide).includes(data.side as GuestSide))) return fail("INVALID_SIDE", "Choose a valid wedding side.", 422);
  const side = typeof data.side === "string" ? data.side as GuestSide : GuestSide.UNASSIGNED;
  const partySize = Number(data.partySize ?? 1);
  const groupId = typeof data.groupId === "string" && data.groupId ? data.groupId : null;
  if (!fullName || fullName.length > 120) return fail("INVALID_NAME", "Enter a guest name (up to 120 characters).", 422);
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) return fail("INVALID_EMAIL", "Enter a valid email address or leave it blank.", 422);
  if (phone.length > 32 || notes.length > 1000) return fail("FIELD_TOO_LONG", "Phone must be 32 characters or fewer and notes 1,000 characters or fewer.", 422);
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) return fail("INVALID_PARTY_SIZE", "Party size must be between 1 and 20.", 422);
  try {
    if (groupId && !await prisma.guestGroup.findFirst({ where: { id: groupId, workspaceId }, select: { id: true } })) return fail("INVALID_GROUP", "Choose a guest group from this wedding.", 422);
    const updated = await prisma.guest.update({ where: { id: guestId }, data: { fullName, email: email || null, phone: phone || null, notes: notes || null, side, partySize, groupId }, include: { group: { select: { id: true, name: true } }, rsvp: { select: { status: true, additionalGuestCount: true } }, invitationDeliveries: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true, email: true, createdAt: true, sentAt: true, failureReason: true } } } });
    return NextResponse.json({ data: updated });
  } catch (error) { console.error("Guest update failed:", error); return fail("GUEST_UPDATE_FAILED", "We couldn't save this guest. Please try again.", 503); }
}

export const PATCH = withActivity('Guest updated', originalPATCH);
