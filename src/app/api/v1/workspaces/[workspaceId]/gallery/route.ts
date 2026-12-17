import { withActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";
import { fail, getPlanningAccess } from "@/lib/planning-access";
import { photoSelect } from "@/lib/gallery";
import { getPublicAppOrigin } from "@/lib/app-origin";
import QRCode from "qrcode";

type Context = { params: Promise<{ workspaceId: string }> };
export async function GET(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  try {
    const [albums, photos, settings, events, website] = await Promise.all([
      prisma.galleryAlbum.findMany({ where: { workspaceId }, orderBy: { createdAt: "asc" } }),
      prisma.galleryPhoto.findMany({ where: { workspaceId }, select: photoSelect, orderBy: { createdAt: "desc" } }),
      prisma.gallerySettings.findUnique({ where: { workspaceId } }),
      prisma.event.findMany({ where: { workspaceId }, select: { id: true, name: true } }),
      prisma.weddingWebsite.findUnique({ where: { workspaceId }, select: { slug: true, publishedAt: true } }),
    ]);
    const publicSlug = website?.publishedAt ? website.slug : null;
    const origin = getPublicAppOrigin(request.url);
    const guestGalleryUrl = publicSlug && origin ? new URL(`/gallery/${publicSlug}#share-photo`, origin).toString() : null;
    const qrCode = guestGalleryUrl && settings?.uploadsEnabled && albums.some(album => album.published)
      ? await QRCode.toDataURL(guestGalleryUrl, { width: 360, margin: 4, errorCorrectionLevel: "M" })
      : null;
    return Response.json({ data: { albums, photos, uploadsEnabled: settings?.uploadsEnabled || false, events, publicSlug, guestGalleryUrl, qrCode } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Gallery load failed", error);
    return fail("GALLERY_UNAVAILABLE", "Couldn't load the gallery. Try again.", 503);
  }
}

async function originalPOST(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("INVALID_INPUT", "Check the album details.", 422);
  try {
    if (body.action === "uploads" && typeof body.enabled === "boolean") {
      await prisma.gallerySettings.upsert({ where: { workspaceId }, create: { workspaceId, uploadsEnabled: body.enabled }, update: { uploadsEnabled: body.enabled } });
      return Response.json({ data: { saved: true } });
    }
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const eventId = typeof body.eventId === "string" && body.eventId ? body.eventId : null;
    if (!title || title.length > 120 || description.length > 1000 || typeof body.published !== "boolean") return fail("INVALID_INPUT", "Check the album title and description.", 422);
    if (eventId && !await prisma.event.findFirst({ where: { id: eventId, workspaceId }, select: { id: true } })) return fail("INVALID_EVENT", "Choose an event from this wedding.", 422);
    const data = { title, description: description || null, eventId, published: body.published };
    if (body.id) {
      if (typeof body.id !== "string") return fail("INVALID_INPUT", "Invalid album.", 422);
      const result = await prisma.galleryAlbum.updateMany({ where: { id: body.id, workspaceId }, data });
      if (!result.count) return fail("NOT_FOUND", "Album not found.", 404);
    } else await prisma.galleryAlbum.create({ data: { ...data, workspaceId } });
    return Response.json({ data: { saved: true } });
  } catch (error) {
    console.error("Gallery album save failed", error);
    return fail("GALLERY_SAVE_FAILED", "Couldn't save the gallery. Try again.", 503);
  }
}

async function originalDELETE(request: Request, context: Context) {
  const { workspaceId } = await context.params;
  const access = await getPlanningAccess(workspaceId);
  if (access.error) return access.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return fail("INVALID_INPUT", "Choose an album.", 422);
  try {
    const result = await prisma.galleryAlbum.deleteMany({ where: { id, workspaceId, photos: { none: {} } } });
    if (!result.count) return fail("ALBUM_NOT_EMPTY", "Album not found or still contains photos.", 409);
    return Response.json({ data: { deleted: true } });
  } catch { return fail("GALLERY_DELETE_FAILED", "Couldn't delete the album.", 503); }
}

export const POST = withActivity('Gallery updated', originalPOST);
export const DELETE = withActivity('Album deleted', originalDELETE);
