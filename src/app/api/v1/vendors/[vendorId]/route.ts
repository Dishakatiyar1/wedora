import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/planning-access";

export async function GET(_request: Request, context: { params: Promise<{ vendorId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return fail("UNAUTHENTICATED", "Sign in to view vendor profiles.", 401);
  const { vendorId } = await context.params;
  try {
    const vendor = await prisma.vendor.findFirst({ where: { id: vendorId, published: true } });
    if (!vendor) return fail("VENDOR_NOT_FOUND", "This directory profile is unavailable.", 404);
    return NextResponse.json({ data: vendor }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Vendor profile unavailable:", error);
    return fail("VENDOR_UNAVAILABLE", "We couldn't load this vendor profile.", 503);
  }
}
