import { withActivity } from "@/lib/activity";
import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseTaskWrite } from "@/lib/planning-validation";

type Context = { params: Promise<{ workspaceId: string }> };
const validStatus = new Set(["PENDING", "IN_PROGRESS", "COMPLETED"]);
const validPriority = new Set(["LOW", "MEDIUM", "HIGH"]);

export async function GET(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const search = new URL(request.url).searchParams;
  const query = (search.get("q") || "").trim().slice(0, 100);
  const status = search.get("status");
  const priority = search.get("priority");
  const assignee = search.get("assignee");
  if (status && status !== "all" && !validStatus.has(status)) return fail("INVALID_TASK_STATUS", "Choose a valid task status.", 422);
  if (priority && priority !== "all" && !validPriority.has(priority)) return fail("INVALID_TASK_PRIORITY", "Choose a valid task priority.", 422);
  try {
    const [tasks, members] = await Promise.all([
      prisma.task.findMany({
        where: { workspaceId, archivedAt: null, ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" } }, { description: { contains: query, mode: "insensitive" } }] } : {}), ...(status && status !== "all" ? { status: status as "PENDING" | "IN_PROGRESS" | "COMPLETED" } : {}), ...(priority && priority !== "all" ? { priority: priority as "LOW" | "MEDIUM" | "HIGH" } : {}), ...(assignee === "unassigned" ? { assignedMembershipId: null } : assignee && assignee !== "all" ? { assignedMembershipId: assignee } : {}) },
        include: { assignedTo: { select: { id: true, role: true, user: { select: { name: true, email: true } } } } },
        orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
        take: 500,
      }),
      prisma.membership.findMany({ where: { workspaceId }, include: { user: { select: { name: true, email: true } } }, orderBy: [{ role: "asc" }, { createdAt: "asc" }] }),
    ]);
    return NextResponse.json({ data: tasks, meta: { members } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Wedding tasks could not be loaded:", error);
    return fail("TASKS_UNAVAILABLE", "We couldn't load wedding tasks. Please try again.", 503);
  }
}

async function originalPOST(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid task details.", 400); }
  const parsed = parseTaskWrite(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the task details.", 422);
  const assignedMembershipId = parsed.data.assignedMembershipId as string | null;
  try {
    if (assignedMembershipId && !await prisma.membership.findFirst({ where: { id: assignedMembershipId, workspaceId }, select: { id: true } })) return fail("INVALID_ASSIGNEE", "Choose a member of this wedding team.", 422);
    const task = await prisma.task.create({ data: { ...(parsed.data as Prisma.TaskUncheckedCreateInput), workspaceId, createdById: access.userId }, include: { assignedTo: { select: { id: true, role: true, user: { select: { name: true, email: true } } } } } });
    return NextResponse.json({ data: task }, { status: 201 });
  } catch (error) {
    console.error("Wedding task could not be created:", error);
    return fail("TASK_CREATE_FAILED", "We couldn't save this task. Please try again.", 503);
  }
}

export const POST = withActivity('Task created', originalPOST);
