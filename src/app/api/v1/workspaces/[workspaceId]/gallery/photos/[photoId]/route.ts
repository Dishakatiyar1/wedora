import { withActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { galleryImageResponse } from "@/lib/gallery";

type Context = { params: Promise<{ workspaceId: string; photoId: string }> };
export async function GET(request: Request, context: Context) {
  const { workspaceId, photoId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const photo = await prisma.galleryPhoto.findFirst({ where: { id: photoId, workspaceId }, select: { image: true } });
  if (!photo) return fail("NOT_FOUND", "Photo not found.", 404);
  return galleryImageResponse(photo.image, request, true);
}

async function originalPATCH(request: Request, context: Context) {
  const { workspaceId, photoId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const body = await request.json().catch(() => null);
  if (!body || !["PUBLISHED", "REJECTED", "PENDING"].includes(body.status) || typeof body.albumId !== "string") return fail("INVALID_INPUT", "Choose a status and album.", 422);
  if (!await prisma.galleryAlbum.findFirst({ where: { id: body.albumId, workspaceId }, select: { id: true } })) return fail("INVALID_ALBUM", "Choose an album from this wedding.", 422);
  const result = await prisma.galleryPhoto.updateMany({ where: { id: photoId, workspaceId }, data: { status: body.status, albumId: body.albumId } });
  if (!result.count) return fail("NOT_FOUND", "Photo not found.", 404);
  return Response.json({ data: { saved: true } });
}

async function originalDELETE(_request: Request, context: Context) {
  const { workspaceId, photoId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const result = await prisma.galleryPhoto.deleteMany({ where: { id: photoId, workspaceId } });
  if (!result.count) return fail("NOT_FOUND", "Photo not found.", 404);
  return Response.json({ data: { deleted: true } });
}

export const PATCH = withActivity('Photo updated', originalPATCH);
export const DELETE = withActivity('Photo deleted', originalDELETE);
