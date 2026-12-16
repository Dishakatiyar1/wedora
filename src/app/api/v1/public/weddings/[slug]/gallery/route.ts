import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/planning-access";
import { GalleryInputError, readPhotoForm, saveGalleryPhoto } from "@/lib/gallery";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!/^w-[a-f0-9]{32}$/.test(slug)) return fail("NOT_FOUND", "Gallery unavailable.", 404);
  const website = await prisma.weddingWebsite.findUnique({ where: { slug }, select: { workspaceId: true, publishedAt: true, workspace: { select: { gallery: true } } } });
  if (!website?.publishedAt || !website.workspace.gallery?.uploadsEnabled) return fail("UPLOADS_DISABLED", "Guest uploads are unavailable.", 404);
  try {
    const data = await readPhotoForm(request);
    if (!data.albumId) return fail("ALBUM_REQUIRED", "Choose a published album.", 422);
    await saveGalleryPhoto(website.workspaceId, data, true);
    return Response.json({ data: { submitted: true } }, { status: 201 });
  } catch (error) {
    if (error instanceof GalleryInputError) return fail("PHOTO_UPLOAD_FAILED", error.message, 422);
    console.error("Guest gallery upload failed", error);
    return fail("PHOTO_UPLOAD_FAILED", "Couldn't submit the photo. Try again.", 503);
  }
}
