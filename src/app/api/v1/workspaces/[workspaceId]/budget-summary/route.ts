import { ExpenseCategory } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";

type Context = { params: Promise<{ workspaceId: string }> };
const cents = (value: { toString(): string } | null | undefined) => {
  if (!value) return 0;
  const [whole, fraction = ""] = value.toString().split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
};
const money = (amount: number) => (amount / 100).toFixed(2);

export async function GET(_request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const [workspace, totals, categories, expensesCount, tasks] = await Promise.all([
      prisma.weddingWorkspace.findUnique({ where: { id: workspaceId }, select: { budgetLimit: true, currency: true } }),
      prisma.expense.aggregate({ where: { workspaceId, archivedAt: null }, _sum: { estimatedAmount: true, actualAmount: true, amountPaid: true } }),
      prisma.expense.groupBy({ by: ["category"], where: { workspaceId, archivedAt: null }, _sum: { estimatedAmount: true, actualAmount: true, amountPaid: true }, _count: { _all: true } }),
      prisma.expense.count({ where: { workspaceId, archivedAt: null } }),
      prisma.task.groupBy({ by: ["status"], where: { workspaceId, archivedAt: null }, _count: { _all: true } }),
    ]);
    if (!workspace) return fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404);
    const actualCents = cents(totals._sum.actualAmount);
    const paidCents = cents(totals._sum.amountPaid);
    const budgetCents = cents(workspace.budgetLimit);
    const categoryOrder = Object.values(ExpenseCategory);
    const byCategory = categoryOrder.map((category) => {
      const row = categories.find((item) => item.category === category);
      return { category, count: row?._count._all ?? 0, estimatedAmount: money(cents(row?._sum.estimatedAmount)), actualAmount: money(cents(row?._sum.actualAmount)), amountPaid: money(cents(row?._sum.amountPaid)) };
    }).filter((item) => item.count > 0);
    const taskCounts = { PENDING: 0, IN_PROGRESS: 0, COMPLETED: 0 };
    for (const task of tasks) taskCounts[task.status] = task._count._all;
    return NextResponse.json({ data: {
      currency: workspace.currency,
      budgetLimit: workspace.budgetLimit?.toString() ?? null,
      estimatedTotal: money(cents(totals._sum.estimatedAmount)),
      actualTotal: money(actualCents),
      amountPaid: money(paidCents),
      remainingBudget: workspace.budgetLimit ? money(budgetCents - actualCents) : null,
      unpaidTotal: money(Math.max(actualCents - paidCents, 0)),
      expenseCount: expensesCount,
      categories: byCategory,
      taskCounts,
    } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Budget summary could not be loaded:", error);
    return fail("BUDGET_SUMMARY_UNAVAILABLE", "We couldn't load your wedding totals. Please try again.", 503);
  }
}
