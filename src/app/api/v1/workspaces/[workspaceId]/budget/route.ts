import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseMoney } from "@/lib/planning-validation";

type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const workspace = await prisma.weddingWorkspace.findUnique({ where: { id: workspaceId }, select: { budgetLimit: true, currency: true } });
    if (!workspace) return fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404);
    return NextResponse.json({ data: { budgetLimit: workspace.budgetLimit?.toString() ?? null, currency: workspace.currency } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Wedding budget could not be loaded:", error);
    return fail("BUDGET_UNAVAILABLE", "We couldn't load your wedding budget. Please try again.", 503);
  }
}

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send a valid budget amount.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body) || !("budgetLimit" in body)) return fail("VALIDATION_ERROR", "Provide a budget amount or null to clear it.", 422);
  const value = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>).budgetLimit : undefined;
  const parsed = parseMoney(value, "Budget", true);
  if (parsed.error) return fail("VALIDATION_ERROR", parsed.error, 422);
  try {
    const workspace = await prisma.weddingWorkspace.update({ where: { id: workspaceId }, data: { budgetLimit: parsed.value ?? null }, select: { budgetLimit: true, currency: true } });
    return NextResponse.json({ data: { budgetLimit: workspace.budgetLimit?.toString() ?? null, currency: workspace.currency } });
  } catch (error) {
    console.error("Wedding budget could not be updated:", error);
    return fail("BUDGET_UPDATE_FAILED", "We couldn't save your wedding budget. Please try again.", 503);
  }
}

export const PATCH = withActivity('Budget updated', originalPATCH);
