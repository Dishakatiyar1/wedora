import { withActivity } from "@/lib/activity";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { readWebsiteDraft, websitePublicContent } from "@/lib/wedding-website";

async function originalPOST(request: Request, context: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  if (access.membership.role !== "ADMIN") return fail("FORBIDDEN", "Only wedding admins can publish or unpublish the website.", 403);
  let body: unknown;
  try { body = await request.json(); } catch { return fail("INVALID_JSON", "Choose a publication action.", 400); }
  const action = body && typeof body === "object" && "action" in body ? body.action : null;
  if (action !== "publish" && action !== "unpublish") return fail("INVALID_ACTION", "Choose publish or unpublish.", 422);
  try {
    const draft = await readWebsiteDraft(workspaceId);
    const publishedAt = action === "publish" ? new Date() : null;
    await prisma.weddingWebsite.update({ where: { id: draft.id }, data: { publishedAt, publishedContent: action === "publish" ? websitePublicContent(draft) as Prisma.InputJsonValue : Prisma.DbNull } });
    return NextResponse.json({ data: { slug: draft.slug, publishedAt } });
  } catch (error) {
    console.error("Website publication failed:", error);
    return fail("PUBLICATION_FAILED", "We couldn't update website publication. Please try again.", 503);
  }
}

export const POST = withActivity('Website publication updated', originalPOST);
