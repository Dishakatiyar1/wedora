import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function error(message: string, status: number, code: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

async function originalPATCH(request: Request, context: RouteContext<"/api/v1/workspaces/[workspaceId]">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return error("Sign in to edit this wedding.", 401, "UNAUTHENTICATED");
  const { workspaceId } = await context.params;
  const actor = await prisma.membership.findFirst({ where: { workspaceId, userId: session.user.id } });
  if (!actor) return error("Wedding workspace not found.", 404, "WORKSPACE_NOT_FOUND");
  if (actor.role !== "ADMIN") return error("Only a wedding Admin can change these details.", 403, "ADMIN_REQUIRED");

  let body: unknown;
  try { body = await request.json(); } catch { return error("Send the wedding details as valid JSON.", 400, "INVALID_JSON"); }
  if (!body || typeof body !== "object") return error("Wedding details are required.", 400, "VALIDATION_ERROR");

  const data = body as Record<string, unknown>;
  const partnerOne = typeof data.partnerOne === "string" ? data.partnerOne.trim() : "";
  const partnerTwo = typeof data.partnerTwo === "string" ? data.partnerTwo.trim() : "";
  const dateText = typeof data.weddingDate === "string" ? data.weddingDate : "";
  const city = typeof data.city === "string" ? data.city.trim() : "";
  const venue = typeof data.venue === "string" ? data.venue.trim() : "";
  if (partnerOne.length < 2 || partnerOne.length > 100 || partnerTwo.length < 2 || partnerTwo.length > 100) {
    return error("Enter both partner names using 2 to 100 characters.", 422, "INVALID_PARTNER_NAMES");
  }
  let weddingDate: Date | null = null;
  if (dateText) {
    const parsed = new Date(`${dateText}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateText) {
      return error("Choose a valid wedding date.", 422, "INVALID_WEDDING_DATE");
    }
    weddingDate = parsed;
  }
  if (city.length > 120 || venue.length > 160) return error("City must be 120 characters or fewer and venue 160 characters or fewer.", 422, "LOCATION_TOO_LONG");

  const workspace = await prisma.weddingWorkspace.update({
    where: { id: workspaceId },
    data: { name: `${partnerOne} & ${partnerTwo}`, partnerOne, partnerTwo, weddingDate, city: city || null, venue: venue || null },
    select: { id: true, name: true, partnerOne: true, partnerTwo: true, weddingDate: true, city: true, venue: true },
  });
  return NextResponse.json({ data: workspace });
}

export const PATCH = withActivity('Wedding details updated', originalPATCH);
