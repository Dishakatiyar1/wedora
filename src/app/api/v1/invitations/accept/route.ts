import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token")?.trim() ?? "";
  if (token.length < 32 || token.length > 100) return errorResponse("INVALID_INVITATION", "This invitation link is invalid.", 404);
  const tokenHash = createHash("sha256").update(token).digest("hex");
  let invitation;
  try {
    invitation = await prisma.workspaceInvitation.findUnique({ where: { tokenHash }, include: { workspace: { select: { name: true } } } });
  } catch (error) {
    console.error("Invitation lookup failed:", error);
    return errorResponse("INVITATION_LOOKUP_FAILED", "We couldn’t check this invitation right now. Please try again.", 503);
  }
  if (!invitation || invitation.revokedAt || invitation.acceptedAt || invitation.expiresAt <= new Date()) {
    return errorResponse("INVITATION_UNAVAILABLE", "This invitation is expired or no longer active. Ask the wedding Admin to send a new one.", 410);
  }
  return NextResponse.json({ data: { email: invitation.email, weddingName: invitation.workspace.name, role: invitation.role } });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return errorResponse("UNAUTHENTICATED", "Sign in or create an account with the invited email to continue.", 401);
  if (!session.user.emailVerified) return errorResponse("EMAIL_NOT_VERIFIED", "Verify your email before accepting this invitation.", 403);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_JSON", "Send a valid invitation token.", 400);
  }
  const token = body && typeof body === "object" && "token" in body && typeof body.token === "string" ? body.token.trim() : "";
  if (token.length < 32 || token.length > 100) return errorResponse("INVALID_INVITATION", "This invitation link is invalid.", 404);
  const tokenHash = createHash("sha256").update(token).digest("hex");
  let invitation;
  try {
    invitation = await prisma.workspaceInvitation.findUnique({ where: { tokenHash } });
  } catch (error) {
    console.error("Invitation acceptance lookup failed:", error);
    return errorResponse("INVITATION_LOOKUP_FAILED", "We couldn’t check this invitation right now. Please try again.", 503);
  }
  if (!invitation || invitation.revokedAt || invitation.acceptedAt || invitation.expiresAt <= new Date()) {
    return errorResponse("INVITATION_UNAVAILABLE", "This invitation is expired or no longer active. Ask the wedding Admin to send a new one.", 410);
  }
  if (session.user.email.toLowerCase() !== invitation.email.toLowerCase()) {
    return errorResponse("INVITATION_EMAIL_MISMATCH", `This invitation was sent to ${invitation.email}. Sign in with that email address.`, 403);
  }

  try {
    await prisma.$transaction(async (tx) => {
      const claimed = await tx.workspaceInvitation.updateMany({
        where: { id: invitation.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { acceptedAt: new Date() },
      });
      if (claimed.count !== 1) throw new Error("INVITATION_ALREADY_CLAIMED");
      const membership = await tx.membership.findUnique({ where: { workspaceId_userId: { workspaceId: invitation.workspaceId, userId: session.user.id } } });
      if (!membership) {
        await tx.membership.create({ data: { workspaceId: invitation.workspaceId, userId: session.user.id, role: invitation.role } });
      } else if (membership.role === "MANAGER" && invitation.role === "ADMIN") {
        await tx.membership.update({ where: { id: membership.id }, data: { role: "ADMIN" } });
      }
    });
    return NextResponse.json({ data: { status: "accepted", workspaceId: invitation.workspaceId } });
  } catch (error) {
    if (error instanceof Error && error.message === "INVITATION_ALREADY_CLAIMED") return errorResponse("INVITATION_UNAVAILABLE", "This invitation has already been accepted or is no longer active.", 409);
    console.error("Invitation acceptance failed:", error);
    return errorResponse("INVITATION_ACCEPT_FAILED", "We couldn’t accept this invitation. Please try again.", 500);
  }
}
