import { withActivity } from "@/lib/activity";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { escapeHtml, sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getPublicAppOrigin, teamInvitationUrl } from "@/lib/app-origin";

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

async function originalPOST(_request: Request, { params }: { params: Promise<{ workspaceId: string; invitationId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return errorResponse("UNAUTHENTICATED", "Sign in to resend this invitation.", 401);
  const { workspaceId, invitationId } = await params;
  let membership;
  try {
    membership = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } } });
  } catch (error) {
    console.error("Invitation permission lookup failed:", error);
    return errorResponse("MEMBERSHIP_LOOKUP_FAILED", "We couldn’t verify your workspace access. Please try again.", 503);
  }
  if (!membership || membership.role !== "ADMIN") return errorResponse("FORBIDDEN", "Only a wedding Admin can resend invitations.", 403);

  let invitation;
  try {
    invitation = await prisma.workspaceInvitation.findFirst({ where: { id: invitationId, workspaceId, revokedAt: null }, include: { workspace: true } });
  } catch (error) {
    console.error("Invitation lookup before resend failed:", error);
    return errorResponse("INVITATION_LOOKUP_FAILED", "We couldn’t load this invitation. Please try again.", 503);
  }
  if (!invitation || invitation.acceptedAt || invitation.revokedAt) return errorResponse("INVITATION_UNAVAILABLE", "This invitation is no longer active.", 404);
  const appOrigin = getPublicAppOrigin(_request.url);
  if (!appOrigin) return errorResponse("APP_URL_INVALID", "Invitation links are not configured. Set a secure APP_URL and try again.", 503);
  const roleLabel = invitation.role === "ADMIN" ? "Admin" : "Manager";
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  try {
    await prisma.workspaceInvitation.update({ where: { id: invitation.id }, data: { tokenHash, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), deliveryStatus: "PENDING" } });
  } catch (error) {
    console.error("Invitation token refresh failed:", error);
    return errorResponse("INVITATION_UPDATE_FAILED", "We couldn’t prepare a new invitation link. Please try again.", 503);
  }

  const url = teamInvitationUrl(appOrigin, token);
  try {
    const weddingName = escapeHtml(invitation.workspace.name);
    const safeUrl = escapeHtml(url);
    await sendTransactionalEmail({
      to: invitation.email,
      subject: `You’re invited to help with ${invitation.workspace.name} on Wedora`,
      text: `You’ve been invited as a ${roleLabel} to ${invitation.workspace.name}. Accept the invitation within 7 days: ${url}`,
      html: `<p>You’ve been invited as a ${roleLabel} to <strong>${weddingName}</strong> on Wedora.</p><p><a href="${safeUrl}">Accept ${roleLabel} invitation</a></p><p>This invitation expires in 7 days. If you weren’t expecting it, you can ignore this email.</p>`,
    });
    await prisma.workspaceInvitation.update({ where: { id: invitation.id }, data: { deliveryStatus: "SENT" } });
    return NextResponse.json({ data: { status: "sent" } });
  } catch (error) {
    console.error("Workspace invitation resend failed:", error);
    return errorResponse("INVITATION_EMAIL_FAILED", "The invitation could not be sent. Check your email configuration and try again.", 502);
  }
}

export const POST = withActivity('Invitation resend requested', originalPOST);
