import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ workspaceId: string }> };
async function originalPOST(request: Request, context: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in to create guest groups." } }, { status: 401 });
  const { workspaceId } = await context.params;
  let membership;
  try { membership = await prisma.membership.findUnique({ where: { workspaceId_userId: { workspaceId, userId: session.user.id } }, select: { id: true } }); }
  catch (error) { console.error("Guest group membership check failed:", error); return NextResponse.json({ error: { code: "ACCESS_CHECK_FAILED", message: "We couldn't confirm your wedding access. Please try again." } }, { status: 503 }); }
  if (!membership) return NextResponse.json({ error: { code: "WORKSPACE_NOT_FOUND", message: "Wedding workspace not found." } }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: { code: "INVALID_JSON", message: "Send the group name as valid JSON." } }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: { code: "INVALID_GROUP_NAME", message: "Enter a group name up to 60 characters." } }, { status: 422 });
  const name = typeof (body as { name?: unknown }).name === "string" ? (body as { name: string }).name.trim().replace(/\s+/g, " ") : "";
  if (!name || name.length > 60) return NextResponse.json({ error: { code: "INVALID_GROUP_NAME", message: "Enter a group name up to 60 characters." } }, { status: 422 });
  try {
    const group = await prisma.guestGroup.create({ data: { workspaceId, name }, select: { id: true, name: true } });
    return NextResponse.json({ data: group }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: { code: "GROUP_EXISTS", message: "A group with that name already exists." } }, { status: 409 });
    console.error("Guest group creation failed:", error);
    return NextResponse.json({ error: { code: "GROUP_CREATE_FAILED", message: "We couldn't save the group. Please try again." } }, { status: 503 });
  }
}

export const POST = withActivity('Guest group created', originalPOST);
