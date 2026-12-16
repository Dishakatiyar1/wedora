import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { parseVendorWrite } from "@/lib/vendor-validation";

type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const vendors = await prisma.workspaceVendor.findMany({
      where: { workspaceId, archivedAt: null },
      include: { expenses: { where: { workspaceId, archivedAt: null }, select: { id: true, title: true, actualAmount: true, amountPaid: true, paymentStatus: true }, orderBy: { createdAt: "desc" } } },
      orderBy: [{ favorite: "desc" }, { updatedAt: "desc" }],
    });
    return NextResponse.json({ data: vendors }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Wedding shortlist unavailable:", error);
    return fail("SHORTLIST_UNAVAILABLE", "We couldn't load your wedding shortlist. Please try again.", 503);
  }
}

async function originalPOST(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Send valid vendor details.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION_ERROR", "Vendor details are required.", 422);
  const vendorId = (body as Record<string, unknown>).vendorId;
  try {
    if (typeof vendorId === "string" && vendorId) {
      const [vendor, workspace, existing] = await Promise.all([
        prisma.vendor.findFirst({ where: { id: vendorId, published: true } }),
        prisma.weddingWorkspace.findUnique({ where: { id: workspaceId }, select: { currency: true } }),
        prisma.workspaceVendor.findUnique({ where: { workspaceId_vendorId: { workspaceId, vendorId } } }),
      ]);
      if (!vendor || !workspace) return fail("VENDOR_NOT_FOUND", "This directory profile is unavailable.", 404);
      if (existing && !existing.archivedAt) return fail("ALREADY_SHORTLISTED", "This vendor is already on your shortlist.", 409);
      if (existing) {
        const restored = await prisma.workspaceVendor.update({ where: { id: existing.id }, data: { archivedAt: null } });
        return NextResponse.json({ data: restored });
      }
      const saved = await prisma.workspaceVendor.create({ data: { workspaceId, vendorId, name: vendor.name, category: vendor.category, city: vendor.city, description: vendor.description, contactEmail: vendor.contactEmail, phone: vendor.phone, website: vendor.website, portfolioUrl: vendor.portfolioUrl, quotedPrice: vendor.currency === workspace.currency ? vendor.startingPrice : null } });
      return NextResponse.json({ data: saved }, { status: 201 });
    }
    const parsed = parseVendorWrite(body);
    if (parsed.error || !parsed.data) return fail("VALIDATION_ERROR", parsed.error || "Check the vendor details.", 422);
    const saved = await prisma.workspaceVendor.create({ data: { ...(parsed.data as Prisma.WorkspaceVendorUncheckedCreateInput), workspaceId } });
    return NextResponse.json({ data: saved }, { status: 201 });
  } catch (error) {
    console.error("Wedding vendor could not be added:", error);
    return fail("VENDOR_CREATE_FAILED", "We couldn't add this vendor. Please try again.", 503);
  }
}

export const POST = withActivity('Vendor shortlisted', originalPOST);
