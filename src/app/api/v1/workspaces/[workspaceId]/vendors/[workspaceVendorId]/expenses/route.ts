import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseExpenseWrite } from "@/lib/planning-validation";

async function originalPOST(request: Request, context: { params: Promise<{ workspaceId: string; workspaceVendorId: string }> }) {
  const { workspaceId, workspaceVendorId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid expense details.", 400); }
  const parsed = parseExpenseWrite(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the expense details.", 422);
  try {
    const vendor = await prisma.workspaceVendor.findFirst({ where: { id: workspaceVendorId, workspaceId, archivedAt: null }, select: { id: true } });
    if (!vendor) return fail("VENDOR_NOT_FOUND", "This vendor is no longer on the shortlist.", 404);
    const expense = await prisma.expense.create({ data: { ...(parsed.data as Prisma.ExpenseUncheckedCreateInput), workspaceId, workspaceVendorId, createdById: access.userId } });
    return NextResponse.json({ data: expense }, { status: 201 });
  } catch (error) {
    console.error("Vendor expense could not be recorded:", error);
    return fail("EXPENSE_CREATE_FAILED", "We couldn't record this vendor expense. Please try again.", 503);
  }
}

export const POST = withActivity('Vendor expense created', originalPOST);
