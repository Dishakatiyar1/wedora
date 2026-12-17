import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ workspaceId: string }> };
export async function GET(_request: Request, context: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in to view wedding invitations." } }, { status: 401 });
  const { workspaceId } = await context.params;
  try {
    const membership = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } }, select: { id: true } });
    if (!membership) return NextResponse.json({ error: { code: "WORKSPACE_NOT_FOUND", message: "Wedding workspace not found." } }, { status: 404 });
    const deliveries = await prisma.invitationDelivery.findMany({
      where: { guest: { workspaceId } }, orderBy: { createdAt: "desc" }, take: 200,
      select: { id: true, email: true, type: true, status: true, failureReason: true, createdAt: true, sentAt: true, guest: { select: { id: true, fullName: true, email: true, rsvp: { select: { status: true } } } } },
    });
    return NextResponse.json({ data: { deliveries, limited: deliveries.length === 200 } }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) { console.error("Guest invitation history load failed:", error); return NextResponse.json({ error: { code: "INVITATIONS_UNAVAILABLE", message: "We couldn't load your invitation history. Please try again." } }, { status: 503 }); }
}
