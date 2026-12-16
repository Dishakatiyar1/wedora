UPDATE "GalleryPhoto" SET "status" = 'PUBLISHED'
WHERE "guestUpload" = true AND "status" = 'PENDING' AND "albumId" IS NOT NULL;
