import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { VendorCategory } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/planning-access";
import { parseMoney } from "@/lib/planning-validation";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return fail("UNAUTHENTICATED", "Sign in to browse the vendor directory.", 401);
  const search = new URL(request.url).searchParams;
  const category = search.get("category");
  if (category && category !== "all" && !Object.values(VendorCategory).includes(category as VendorCategory)) return fail("INVALID_CATEGORY", "Choose a valid vendor category.", 422);
  const maxPrice = parseMoney(search.get("maxPrice"), "Maximum budget");
  if (maxPrice.error) return fail("INVALID_BUDGET", maxPrice.error, 422);
  const currency = (search.get("currency") || "").toUpperCase();
  if (maxPrice.value && !/^[A-Z]{3}$/.test(currency)) return fail("INVALID_CURRENCY", "Choose a currency when filtering by budget.", 422);
  const q = (search.get("q") || "").trim().slice(0, 100);
  const city = (search.get("city") || "").trim().slice(0, 120);
  const page = Math.max(1, Math.min(10000, Number.parseInt(search.get("page") || "1", 10) || 1));
  const limit = 24;
  try {
    const where = { published: true, ...(category && category !== "all" ? { category: category as VendorCategory } : {}), ...(city ? { city: { contains: city, mode: "insensitive" as const } } : {}), ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { city: { contains: q, mode: "insensitive" as const } }] } : {}), ...(maxPrice.value ? { currency, startingPrice: { lte: maxPrice.value, not: null } } : {}) };
    const [vendors, total] = await Promise.all([
      prisma.vendor.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (page - 1) * limit, take: limit }),
      prisma.vendor.count({ where }),
    ]);
    return NextResponse.json({ data: vendors, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Vendor directory unavailable:", error);
    return fail("DIRECTORY_UNAVAILABLE", "We couldn't load the vendor directory. Please try again.", 503);
  }
}
