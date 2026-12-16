import { withActivity } from "@/lib/activity";
import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseTaskWrite } from "@/lib/planning-validation";

type Context = { params: Promise<{ workspaceId: string; taskId: string }> };

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId, taskId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid task details.", 400); }
  const parsed = parseTaskWrite(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the task details.", 422);
  const assignedMembershipId = parsed.data.assignedMembershipId as string | null;
  try {
    if (assignedMembershipId && !await prisma.membership.findFirst({ where: { id: assignedMembershipId, workspaceId }, select: { id: true } })) return fail("INVALID_ASSIGNEE", "Choose a member of this wedding team.", 422);
    const result = await prisma.task.updateMany({ where: { id: taskId, workspaceId, archivedAt: null }, data: parsed.data as Prisma.TaskUpdateManyMutationInput });
    if (!result.count) return fail("TASK_NOT_FOUND", "This task is no longer in the wedding list.", 404);
    const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId }, include: { assignedTo: { select: { id: true, role: true, user: { select: { name: true, email: true } } } } } });
    return NextResponse.json({ data: task });
  } catch (error) {
    console.error("Wedding task could not be updated:", error);
    return fail("TASK_UPDATE_FAILED", "We couldn't save this task. Please try again.", 503);
  }
}

async function originalDELETE(_request: Request, context: Context) {
  const { workspaceId, taskId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const result = await prisma.task.updateMany({ where: { id: taskId, workspaceId, archivedAt: null }, data: { archivedAt: new Date() } });
    if (!result.count) return fail("TASK_NOT_FOUND", "This task is no longer in the wedding list.", 404);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Wedding task could not be archived:", error);
    return fail("TASK_ARCHIVE_FAILED", "We couldn't archive this task. Please try again.", 503);
  }
}

export const PATCH = withActivity('Task updated', originalPATCH);
export const DELETE = withActivity('Task archived', originalDELETE);
