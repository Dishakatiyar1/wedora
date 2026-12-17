import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { InvitationDeliveryStatus, InvitationType } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { makeGuestInvitationEmail, createGuestInvitationToken } from "@/lib/guest-invitations";
import { sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });
type Context = { params: Promise<{ workspaceId: string }> };

async function originalPOST(request: Request, context: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return fail("UNAUTHENTICATED", "Sign in to send wedding invitations.", 401);
  const { workspaceId } = await context.params;
  let workspace;
  try {
    workspace = await prisma.weddingWorkspace.findFirst({
      where: { id: workspaceId, memberships: { some: { userId: session.user.id } } },
      select: { id: true, name: true, partnerOne: true, partnerTwo: true, weddingDate: true, timezone: true, venue: true, city: true },
    });
  } catch (error) { console.error("Invitation workspace lookup failed:", error); return fail("WORKSPACE_LOOKUP_FAILED", "We couldn't confirm your wedding access. Please try again.", 503); }
  if (!workspace) return fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404);

  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Select guests to invite and try again.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION_ERROR", "Select at least one guest to invite.", 422);
  const candidate = (body as { guestIds?: unknown }).guestIds;
  if (!Array.isArray(candidate) || candidate.length < 1 || candidate.length > 25 || candidate.some((id) => typeof id !== "string" || !id.trim())) {
    return fail("INVALID_GUEST_SELECTION", "Select between 1 and 25 guests for each email batch.", 422);
  }
  const guestIds = [...new Set(candidate as string[])];
  if (guestIds.length !== candidate.length) return fail("DUPLICATE_GUEST_SELECTION", "Each guest can appear only once in an invitation batch.", 422);

  const configuredAppUrl = process.env.APP_URL?.trim();
  if (!configuredAppUrl && process.env.NODE_ENV === "production") return fail("APP_URL_NOT_CONFIGURED", "Guest invitation links are not configured. Set APP_URL and try again.", 503);
  let appOrigin: string;
  try {
    const appUrl = new URL(configuredAppUrl || request.url);
    if (appUrl.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(appUrl.hostname))) return fail("APP_URL_INVALID", "Set APP_URL to the secure public Wedora address and try again.", 503);
    appOrigin = appUrl.origin;
  } catch { return fail("APP_URL_INVALID", "Set APP_URL to the public Wedora address and try again.", 503); }

  let guests;
  try {
    guests = await prisma.guest.findMany({
      where: { id: { in: guestIds }, workspaceId, archivedAt: null },
      select: { id: true, fullName: true, email: true },
    });
  } catch (error) { console.error("Invitation guest lookup failed:", error); return fail("GUEST_LOOKUP_FAILED", "We couldn't load the selected guests. Please try again.", 503); }

  const known = new Set(guests.map((guest) => guest.id));
  const results: Array<{ guestId: string; status: "SENT" | "FAILED" | "SKIPPED"; message: string }> = [];
  for (const guestId of guestIds) {
    const guest = guests.find((item) => item.id === guestId);
    if (!guest) { results.push({ guestId, status: "SKIPPED", message: known.has(guestId) ? "This guest is unavailable." : "This guest is not in this wedding." }); continue; }
    const email = guest.email?.trim().toLowerCase();
    if (!email) { results.push({ guestId, status: "SKIPPED", message: "Add an email address before sending an invitation." }); continue; }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { results.push({ guestId, status: "SKIPPED", message: "This guest's email address is invalid. Update it before sending." }); continue; }

    const { rawToken, tokenHash } = createGuestInvitationToken();
    const now = new Date();
    const baseExpiry = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    const weddingExpiry = workspace.weddingDate ? new Date(workspace.weddingDate.getTime() + 90 * 24 * 60 * 60 * 1000) : baseExpiry;
    const expiresAt = weddingExpiry > baseExpiry ? weddingExpiry : baseExpiry;
    let deliveryId: string;
    try {
      const created = await prisma.$transaction(async (tx) => {
        await tx.guestInvitationToken.updateMany({ where: { guestId, revokedAt: null }, data: { revokedAt: now } });
        const token = await tx.guestInvitationToken.create({ data: { guestId, tokenHash, expiresAt } });
        const delivery = await tx.invitationDelivery.create({ data: { guestId, tokenId: token.id, email, type: InvitationType.INITIAL_INVITATION, status: InvitationDeliveryStatus.PENDING } });
        return delivery;
      });
      deliveryId = created.id;
    } catch (error) {
      console.error("Guest invitation preparation failed:", error);
      results.push({ guestId, status: "FAILED", message: "We couldn't prepare this invitation. Please try again." });
      continue;
    }

    const inviteUrl = new URL(`/guest-invitation/${rawToken}`, appOrigin).toString();
    const coupleName = workspace.partnerOne && workspace.partnerTwo ? `${workspace.partnerOne} & ${workspace.partnerTwo}` : workspace.name;
    const emailContent = makeGuestInvitationEmail({ guestName: guest.fullName, coupleName, weddingDate: workspace.weddingDate, timezone: workspace.timezone, venue: workspace.venue, city: workspace.city, url: inviteUrl });
    let sent;
    try { sent = await sendTransactionalEmail({ to: email, ...emailContent }); }
    catch (error) {
      console.error("Guest invitation delivery failed:", error);
      try { await prisma.invitationDelivery.update({ where: { id: deliveryId }, data: { status: InvitationDeliveryStatus.FAILED, failureReason: "Email provider could not deliver this invitation." } }); }
      catch (updateError) { console.error("Guest invitation failure status could not be saved:", updateError); }
      results.push({ guestId, status: "FAILED", message: "Email could not be sent. Check the email provider settings, then retry." });
      continue;
    }
    try {
      await prisma.invitationDelivery.update({ where: { id: deliveryId }, data: { status: InvitationDeliveryStatus.SENT, sentAt: new Date(), providerMessageId: sent.providerMessageId ?? null } });
      results.push({ guestId, status: "SENT", message: `Invitation sent to ${email}.` });
    } catch (error) {
      console.error("Guest invitation was sent but its status could not be saved:", error);
      results.push({ guestId, status: "SENT", message: `Email was sent to ${email}, but its delivery status could not be updated. Avoid resending immediately.` });
    }
  }
  return NextResponse.json({ data: { results } });
}

export const POST = withActivity('Guest invitation delivery requested', originalPOST);
