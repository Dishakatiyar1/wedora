import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseVendorWrite } from "@/lib/vendor-validation";

type Context = { params: Promise<{ workspaceId: string; workspaceVendorId: string }> };

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId, workspaceVendorId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid vendor details.", 400); }
  const parsed = parseVendorWrite(body);
  if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the vendor details.", 422);
  try {
    const result = await prisma.workspaceVendor.updateMany({ where: { id: workspaceVendorId, workspaceId, archivedAt: null }, data: parsed.data as Prisma.WorkspaceVendorUpdateManyMutationInput });
    if (!result.count) return fail("VENDOR_NOT_FOUND", "This vendor is no longer on the shortlist.", 404);
    const vendor = await prisma.workspaceVendor.findFirst({ where: { id: workspaceVendorId, workspaceId } });
    return NextResponse.json({ data: vendor });
  } catch (error) {
    console.error("Wedding vendor could not be updated:", error);
    return fail("VENDOR_UPDATE_FAILED", "We couldn't save this vendor. Please try again.", 503);
  }
}

async function originalDELETE(_request: Request, context: Context) {
  const { workspaceId, workspaceVendorId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const result = await prisma.workspaceVendor.updateMany({ where: { id: workspaceVendorId, workspaceId, archivedAt: null }, data: { archivedAt: new Date() } });
    if (!result.count) return fail("VENDOR_NOT_FOUND", "This vendor is no longer on the shortlist.", 404);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Wedding vendor could not be archived:", error);
    return fail("VENDOR_ARCHIVE_FAILED", "We couldn't remove this vendor from the shortlist.", 503);
  }
}

export const PATCH = withActivity('Vendor updated', originalPATCH);
export const DELETE = withActivity('Vendor removed', originalDELETE);
