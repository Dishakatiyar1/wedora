CREATE TABLE "ActivityLog" (
  "id" TEXT PRIMARY KEY,
  "workspaceId" TEXT NOT NULL REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE,
  "actorId" TEXT,
  "actorName" TEXT,
  "action" TEXT NOT NULL,
  "referenceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ActivityLog_workspaceId_createdAt_id_idx" ON "ActivityLog"("workspaceId","createdAt","id");
