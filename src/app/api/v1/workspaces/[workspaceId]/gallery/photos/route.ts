import { withActivity } from "@/lib/activity";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { GalleryInputError, readPhotoForm, saveGalleryPhoto } from "@/lib/gallery";

async function originalPOST(request: Request, context: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const data = await readPhotoForm(request);
    if (!data.albumId) return fail("ALBUM_REQUIRED", "Choose an album for this photo.", 422);
    return Response.json({ data: await saveGalleryPhoto(workspaceId, data, false) }, { status: 201 });
  } catch (error) {
    if (error instanceof GalleryInputError) return fail("PHOTO_UPLOAD_FAILED", error.message, 422);
    console.error("Gallery upload failed", error);
    return fail("PHOTO_UPLOAD_FAILED", "Couldn't upload the photo. Try again.", 503);
  }
}

export const POST = withActivity('Photo uploaded', originalPOST);
