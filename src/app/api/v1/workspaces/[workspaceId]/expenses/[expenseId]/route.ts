import { withActivity } from "@/lib/activity";
import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseExpenseWrite } from "@/lib/planning-validation";

type Context = { params: Promise<{ workspaceId: string; expenseId: string }> };

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId, expenseId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid expense details.", 400); }
  const parsed = parseExpenseWrite(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the expense details.", 422);
  try {
    const result = await prisma.expense.updateMany({ where: { id: expenseId, workspaceId, archivedAt: null }, data: parsed.data as Prisma.ExpenseUpdateManyMutationInput });
    if (!result.count) return fail("EXPENSE_NOT_FOUND", "This expense is no longer in the wedding list.", 404);
    const expense = await prisma.expense.findFirst({ where: { id: expenseId, workspaceId } });
    return NextResponse.json({ data: expense });
  } catch (error) {
    console.error("Wedding expense could not be updated:", error);
    return fail("EXPENSE_UPDATE_FAILED", "We couldn't save this expense. Please try again.", 503);
  }
}

async function originalDELETE(_request: Request, context: Context) {
  const { workspaceId, expenseId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const result = await prisma.expense.updateMany({ where: { id: expenseId, workspaceId, archivedAt: null }, data: { archivedAt: new Date() } });
    if (!result.count) return fail("EXPENSE_NOT_FOUND", "This expense is no longer in the wedding list.", 404);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Wedding expense could not be archived:", error);
    return fail("EXPENSE_ARCHIVE_FAILED", "We couldn't archive this expense. Please try again.", 503);
  }
}

export const PATCH = withActivity('Expense updated', originalPATCH);
export const DELETE = withActivity('Expense archived', originalDELETE);
