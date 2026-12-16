import { withActivity } from "@/lib/activity";
import { ExpenseCategory, ExpensePaymentStatus, Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseExpenseWrite } from "@/lib/planning-validation";

type Context = { params: Promise<{ workspaceId: string }> };
const categories = new Set(Object.values(ExpenseCategory));
const statuses = new Set(Object.values(ExpensePaymentStatus));

export async function GET(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const search = new URL(request.url).searchParams;
  const query = (search.get("q") || "").trim().slice(0, 100);
  const category = search.get("category");
  const paymentStatus = search.get("paymentStatus");
  if (category && category !== "all" && !categories.has(category as ExpenseCategory)) return fail("INVALID_CATEGORY", "Choose a valid expense category.", 422);
  if (paymentStatus && paymentStatus !== "all" && !statuses.has(paymentStatus as ExpensePaymentStatus)) return fail("INVALID_PAYMENT_STATUS", "Choose a valid payment status.", 422);
  try {
    const expenses = await prisma.expense.findMany({
      where: { workspaceId, archivedAt: null, ...(query ? { OR: [{ title: { contains: query, mode: "insensitive" as const } }, { description: { contains: query, mode: "insensitive" as const } }] } : {}), ...(category && category !== "all" ? { category: category as ExpenseCategory } : {}), ...(paymentStatus && paymentStatus !== "all" ? { paymentStatus: paymentStatus as ExpensePaymentStatus } : {}) },
      orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
      take: 500,
      include: { workspaceVendor: { select: { id: true, name: true } } },
    });
    return NextResponse.json({ data: expenses }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Wedding expenses could not be loaded:", error);
    return fail("EXPENSES_UNAVAILABLE", "We couldn't load wedding expenses. Please try again.", 503);
  }
}

async function originalPOST(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid expense details.", 400); }
  const parsed = parseExpenseWrite(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the expense details.", 422);
  try {
    const expense = await prisma.expense.create({ data: { ...(parsed.data as Prisma.ExpenseUncheckedCreateInput), workspaceId, createdById: access.userId } });
    return NextResponse.json({ data: expense }, { status: 201 });
  } catch (error) {
    console.error("Wedding expense could not be created:", error);
    return fail("EXPENSE_CREATE_FAILED", "We couldn't save this expense. Please try again.", 503);
  }
}

export const POST = withActivity('Expense created', originalPOST);
