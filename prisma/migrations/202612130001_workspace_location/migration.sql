ALTER TABLE "WeddingWorkspace"
ADD COLUMN "city" TEXT,
ADD COLUMN "venue" TEXT;

ALTER TABLE "WorkspaceInvitation"
ADD COLUMN "deliveryStatus" TEXT NOT NULL DEFAULT 'PENDING';
