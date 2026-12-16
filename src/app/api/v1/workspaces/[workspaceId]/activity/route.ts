import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";

export async function GET(request: Request, context: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const search = new URL(request.url).searchParams;
  const q = (search.get("q") || "").trim().slice(0, 100);
  const cursor = search.get("cursor");
  try {
    if (cursor && !await prisma.activityLog.findFirst({ where: { id: cursor, workspaceId }, select: { id: true } })) return fail("INVALID_CURSOR", "Refresh the activity history.", 400);
    const rows = await prisma.activityLog.findMany({
      where: { workspaceId, ...(q ? { OR: [{ action: { contains: q, mode: "insensitive" } }, { actorName: { contains: q, mode: "insensitive" } }] } : {}) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), take: 51,
      select: { id: true, action: true, actorName: true, referenceId: true, createdAt: true },
    });
    return Response.json({ data: rows.slice(0, 50), nextCursor: rows.length > 50 ? rows[49].id : null }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Activity history unavailable:", error);
    return fail("ACTIVITY_UNAVAILABLE", "Couldn't load activity history. Try again.", 503);
  }
}
