import "server-only";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const photoSelect = { id: true, albumId: true, caption: true, status: true, guestUpload: true, createdAt: true } as const;
export class GalleryInputError extends Error {}

export async function galleryImageResponse(image: Uint8Array, request: Request, privateImage: boolean) {
  const thumbnail = new URL(request.url).searchParams.get("size") === "thumb";
  const bytes = thumbnail ? await sharp(image).resize(320, 320, { fit: "cover" }).jpeg({ quality: 75 }).toBuffer() : image;
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "image/jpeg", "Cache-Control": privateImage ? "private, no-store" : "no-store", "X-Content-Type-Options": "nosniff",
  } });
}

export async function readPhotoForm(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new GalleryInputError("Choose a photo to upload.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_PHOTO_BYTES + 65536) {
      await reader.cancel();
      throw new GalleryInputError("Photos must be 5 MB or smaller.");
    }
    chunks.push(value);
  }
  const form = await new Response(Buffer.concat(chunks), { headers: { "Content-Type": request.headers.get("content-type") || "" } }).formData();
  const file = form.get("photo");
  if (!(file instanceof File) || !file.size || file.size > MAX_PHOTO_BYTES) throw new GalleryInputError("Choose a photo up to 5 MB.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new GalleryInputError("Choose a JPEG, PNG or WebP photo.");
  const input = Buffer.from(await file.arrayBuffer());
  const image = sharp(input, { limitInputPixels: 25000000, failOn: "error" });
  const metadata = await image.metadata().catch(() => null);
  if (!metadata || !["jpeg", "png", "webp"].includes(metadata.format || "") || (metadata.pages || 1) > 1) throw new GalleryInputError("This image format is not supported.");
  const output = await image.rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer().catch(() => { throw new GalleryInputError("This photo could not be processed."); });
  const caption = String(form.get("caption") || "").trim();
  const albumId = String(form.get("albumId") || "").trim() || null;
  if (caption.length > 300) throw new GalleryInputError("Caption must be 300 characters or fewer.");
  return { image: output, caption: caption || null, albumId };
}

export async function saveGalleryPhoto(workspaceId: string, data: Awaited<ReturnType<typeof readPhotoForm>>, guestUpload: boolean) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${workspaceId}))::text`;
    if (guestUpload) {
      const settings = await tx.gallerySettings.findUnique({ where: { workspaceId } });
      const website = await tx.weddingWebsite.findUnique({ where: { workspaceId }, select: { publishedAt: true } });
      if (!settings?.uploadsEnabled || !website?.publishedAt) throw new GalleryInputError("Guest uploads are unavailable.");
      const recent = await tx.galleryPhoto.count({ where: { workspaceId, guestUpload: true, createdAt: { gte: new Date(Date.now() - 3600000) } } });
      if (recent >= 20) throw new GalleryInputError("The hourly upload limit has been reached. Please try again later.");
    }
    if (await tx.galleryPhoto.count({ where: { workspaceId } }) >= 300) throw new GalleryInputError("This gallery has reached its 300 photo limit.");
    if (data.albumId && !await tx.galleryAlbum.findFirst({ where: { id: data.albumId, workspaceId, ...(guestUpload ? { published: true } : {}) } })) throw new GalleryInputError("Choose an available album from this wedding.");
    const photo = await tx.galleryPhoto.create({ data: { ...data, workspaceId, guestUpload, status: "PUBLISHED" }, select: photoSelect });
    if (guestUpload) await tx.activityLog.create({ data: { workspaceId, actorName: "Guest", action: "Guest photo uploaded", referenceId: photo.id } });
    return photo;
  });
}
