import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/planning-access";
import { galleryImageResponse } from "@/lib/gallery";

export async function GET(request: Request, context: { params: Promise<{ slug: string; photoId: string }> }) {
  const { slug, photoId } = await context.params;
  if (!/^w-[a-f0-9]{32}$/.test(slug)) return fail("NOT_FOUND", "Photo unavailable.", 404);
  const website = await prisma.weddingWebsite.findUnique({ where: { slug }, select: { workspaceId: true, publishedAt: true } });
  if (!website?.publishedAt) return fail("NOT_FOUND", "Photo unavailable.", 404);
  const photo = await prisma.galleryPhoto.findFirst({ where: { id: photoId, workspaceId: website.workspaceId, status: "PUBLISHED", album: { published: true } }, select: { image: true } });
  if (!photo) return fail("NOT_FOUND", "Photo unavailable.", 404);
  return galleryImageResponse(photo.image, request, false);
}
