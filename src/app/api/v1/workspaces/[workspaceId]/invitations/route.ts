import { withActivity } from "@/lib/activity";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { escapeHtml, sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getPublicAppOrigin, teamInvitationUrl } from "@/lib/app-origin";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function responseError(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

async function originalPOST(request: Request, context: RouteContext<"/api/v1/workspaces/[workspaceId]/invitations">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return responseError("UNAUTHENTICATED", "Sign in to invite someone to this wedding.", 401);
  const { workspaceId } = await context.params;
  const membership = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } } });
  if (!membership) return responseError("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404);
  if (membership.role !== "ADMIN") return responseError("ADMIN_REQUIRED", "Only a wedding Admin can invite people.", 403);

  let body: unknown;
  try { body = await request.json(); } catch { return responseError("INVALID_JSON", "Send the invitation details as valid JSON.", 400); }
  if (!body || typeof body !== "object") return responseError("VALIDATION_ERROR", "An email address is required.", 400);
  const rawEmail = "email" in body && typeof body.email === "string" ? body.email.trim() : "";
  const email = rawEmail.toLowerCase();
  if (!emailPattern.test(email) || email.length > 254) return responseError("INVALID_EMAIL", "Enter a valid email address.", 422);
  if (email === session.user.email.toLowerCase()) return responseError("SELF_INVITATION", "Use a different email address for the invitation.", 422);

  const invitee = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
  if (invitee) {
    const existingMembership = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: invitee.id } }, select: { id: true } });
    if (existingMembership) return responseError("ALREADY_A_MEMBER", "This person is already part of the wedding team.", 409);
  }

  const existingInvitation = await prisma.workspaceInvitation.findFirst({
    where: { workspaceId, email: { equals: email, mode: "insensitive" }, role: "MANAGER", acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  if (existingInvitation) return responseError("INVITATION_ALREADY_PENDING", "An invitation is already pending for this email. Resend it from the wedding team list.", 409);

  const appOrigin = getPublicAppOrigin(request.url);
  if (!appOrigin) return responseError("APP_URL_INVALID", "Invitation links are not configured. Set a secure APP_URL and try again.", 503);
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const invitation = await prisma.workspaceInvitation.create({
    data: { workspaceId, email, role: "MANAGER", tokenHash, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), invitedById: session.user.id },
    include: { workspace: { select: { name: true } } },
  });

  const url = teamInvitationUrl(appOrigin, rawToken);
  try {
    const weddingName = escapeHtml(invitation.workspace.name);
    const safeUrl = escapeHtml(url);
    const safeEmail = escapeHtml(invitation.email);
    await sendTransactionalEmail({
      to: invitation.email,
      subject: `You’re invited to help plan ${invitation.workspace.name} on Wedora`,
      text: `You’ve been invited as a Manager to ${invitation.workspace.name}. Accept the invitation within 7 days: ${url}`,
      html: `<p>You’ve been invited as a Manager to <strong>${weddingName}</strong> on Wedora.</p><p>Invitation sent to ${safeEmail}.</p><p><a href="${safeUrl}">Accept Manager invitation</a></p><p>This invitation expires in 7 days. If you weren’t expecting it, you can ignore this email.</p>`,
    });
    await prisma.workspaceInvitation.update({ where: { id: invitation.id }, data: { deliveryStatus: "SENT" } });
    return NextResponse.json({ data: { id: invitation.id, email: invitation.email, role: invitation.role, status: "sent" } }, { status: 201 });
  } catch (error) {
    console.error("Manager invitation delivery failed:", error);
    return NextResponse.json({ data: { id: invitation.id, email: invitation.email, role: invitation.role, status: "failed" }, warning: { code: "INVITATION_EMAIL_FAILED", message: "The invitation was created, but its email could not be sent. Use Resend on the wedding team to try again." } }, { status: 201 });
  }
}

export const POST = withActivity('Team invitation created', originalPOST);
