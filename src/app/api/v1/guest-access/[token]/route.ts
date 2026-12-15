import { NextResponse } from "next/server";
import { findActiveGuestInvitation } from "@/lib/guest-invitations";

type Context = { params: Promise<{ token: string }> };
const invalidLink = () => NextResponse.json({ error: { code: "INVITATION_UNAVAILABLE", message: "This invitation link is invalid, expired, or no longer active. Ask your hosts to send you a new link." } }, { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(_request: Request, context: Context) {
  const { token } = await context.params;
  try {
    const invitation = await findActiveGuestInvitation(token);
    if (!invitation) return invalidLink();
    const { guest } = invitation;
    const coupleName = guest.workspace.partnerOne && guest.workspace.partnerTwo ? `${guest.workspace.partnerOne} & ${guest.workspace.partnerTwo}` : guest.workspace.name;
    return NextResponse.json({ data: { guestName: guest.fullName, coupleName, weddingDate: guest.workspace.weddingDate?.toISOString() ?? null, timezone: guest.workspace.timezone, venue: guest.workspace.venue, city: guest.workspace.city, partySize: guest.partySize, rsvp: guest.rsvp } }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) { console.error("Guest invitation lookup failed:", error); return NextResponse.json({ error: { code: "INVITATION_LOOKUP_FAILED", message: "We couldn't open this invitation right now. Please try again." } }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
