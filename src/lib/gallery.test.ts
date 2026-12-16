// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { GalleryInputError, readPhotoForm } from "./gallery";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

describe("gallery uploads", () => {
  it("re-encodes valid images and trims captions", async () => {
    const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: "white" } }).png().toBuffer();
    const form = new FormData();
    form.set("photo", new Blob([new Uint8Array(png)], { type: "image/png" }), "photo.png");
    form.set("caption", "  Ceremony  ");
    form.set("albumId", "album");
    const result = await readPhotoForm(new Request("http://localhost/upload", { method: "POST", body: form }));
    expect(result.caption).toBe("Ceremony");
    expect(result.albumId).toBe("album");
    expect((await sharp(result.image).metadata()).format).toBe("jpeg");
  });

  it("rejects files pretending to be images", async () => {
    const form = new FormData();
    form.set("photo", new Blob(["not an image"], { type: "image/jpeg" }), "fake.jpg");
    await expect(readPhotoForm(new Request("http://localhost/upload", { method: "POST", body: form }))).rejects.toBeInstanceOf(GalleryInputError);
  });
});
