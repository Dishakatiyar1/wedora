import { NextResponse } from "next/server";
import { publishedWeddingContent } from "@/lib/wedding-website";
import { fail } from "@/lib/planning-access";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  try {
    const content = await publishedWeddingContent(slug);
    if (!content) return fail("WEBSITE_NOT_FOUND", "This wedding website is unavailable.", 404);
    return NextResponse.json({ data: content }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public wedding website unavailable:", error);
    return fail("WEBSITE_UNAVAILABLE", "This wedding website is temporarily unavailable.", 503);
  }
}
