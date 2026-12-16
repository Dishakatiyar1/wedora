import { NextResponse } from "next/server";
import { RSVPStatus } from "@/generated/prisma/client";
import { findActiveGuestInvitation } from "@/lib/guest-invitations";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ token: string }> };
const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });

export async function PUT(request: Request, context: Context) {
  const { token } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send your RSVP as valid JSON.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION_ERROR", "Choose whether you can attend.", 422);
  const data = body as Record<string, unknown>;
  if (data.status !== "ACCEPTED" && data.status !== "DECLINED") return fail("INVALID_RSVP", "Choose yes or no for your RSVP.", 422);
  const status = data.status as RSVPStatus;
  const message = typeof data.message === "string" ? data.message.trim() : "";
  if (message.length > 300) return fail("MESSAGE_TOO_LONG", "Your note must be 300 characters or fewer.", 422);

  try {
    const invitation = await findActiveGuestInvitation(token);
    if (!invitation) return fail("INVITATION_UNAVAILABLE", "This invitation link is invalid, expired, or no longer active. Ask your hosts to send you a new link.", 404);
    const requestedCount = data.additionalGuestCount === undefined ? (invitation.guest.rsvp?.additionalGuestCount ?? 0) : data.additionalGuestCount;
    const maxAdditionalGuests = Math.max(0, invitation.guest.partySize - 1);
    if (typeof requestedCount !== "number" || !Number.isInteger(requestedCount) || requestedCount < 0 || requestedCount > maxAdditionalGuests || (status === RSVPStatus.DECLINED && requestedCount !== 0)) {
      return fail("INVALID_PARTY_SIZE", `Enter a number of additional guests from 0 to ${status === RSVPStatus.DECLINED ? 0 : maxAdditionalGuests}.`, 422);
    }
    const respondedAt = new Date();
    const rsvp = await prisma.$transaction(async (tx) => {
      const saved = await tx.rSVP.upsert({
        where: { guestId: invitation.guest.id },
        create: { guestId: invitation.guest.id, status, additionalGuestCount: requestedCount, message: message || null, respondedAt },
        update: { status, additionalGuestCount: requestedCount, message: message || null, respondedAt },
        select: { status: true, additionalGuestCount: true, message: true, respondedAt: true },
      });
      await tx.guestInvitationToken.update({ where: { id: invitation.id }, data: { lastUsedAt: respondedAt } });
      await tx.activityLog.create({ data: { workspaceId: invitation.guest.workspaceId, actorName: "Guest", action: "Guest RSVP updated", referenceId: invitation.guest.id } });
      return saved;
    });
    return NextResponse.json({ data: { rsvp } }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) { console.error("Guest RSVP update failed:", error); return fail("RSVP_SAVE_FAILED", "We couldn't save your response. Please try again.", 503); }
}
