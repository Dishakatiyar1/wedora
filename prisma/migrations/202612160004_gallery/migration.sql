CREATE TABLE "GallerySettings" (
  "workspaceId" TEXT PRIMARY KEY REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE,
  "uploadsEnabled" BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE "GalleryAlbum" (
  "id" TEXT PRIMARY KEY,
  "workspaceId" TEXT NOT NULL REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE,
  "eventId" TEXT REFERENCES "Event"("id") ON DELETE SET NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "GalleryAlbum_workspaceId_idx" ON "GalleryAlbum"("workspaceId");
CREATE TABLE "GalleryPhoto" (
  "id" TEXT PRIMARY KEY,
  "workspaceId" TEXT NOT NULL REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE,
  "albumId" TEXT REFERENCES "GalleryAlbum"("id") ON DELETE SET NULL,
  "caption" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','PUBLISHED','REJECTED')),
  "guestUpload" BOOLEAN NOT NULL DEFAULT false,
  "image" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "GalleryPhoto_workspaceId_status_createdAt_idx" ON "GalleryPhoto"("workspaceId","status","createdAt");
CREATE INDEX "GalleryPhoto_albumId_idx" ON "GalleryPhoto"("albumId");
