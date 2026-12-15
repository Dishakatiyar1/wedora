CREATE TYPE "GuestSide" AS ENUM ('BRIDE', 'GROOM', 'BOTH', 'UNASSIGNED');
CREATE TYPE "RSVPStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

CREATE TABLE "GuestGroup" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GuestGroup_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Guest" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "groupId" TEXT,
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "side" "GuestSide" NOT NULL DEFAULT 'UNASSIGNED',
    "partySize" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Guest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RSVP" (
    "id" TEXT NOT NULL,
    "guestId" TEXT NOT NULL,
    "status" "RSVPStatus" NOT NULL DEFAULT 'PENDING',
    "additionalGuestCount" INTEGER NOT NULL DEFAULT 0,
    "message" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RSVP_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GuestGroup_workspaceId_name_key" ON "GuestGroup"("workspaceId", "name");
CREATE INDEX "GuestGroup_workspaceId_idx" ON "GuestGroup"("workspaceId");
CREATE INDEX "Guest_workspaceId_archivedAt_createdAt_idx" ON "Guest"("workspaceId", "archivedAt", "createdAt");
CREATE INDEX "Guest_workspaceId_fullName_idx" ON "Guest"("workspaceId", "fullName");
CREATE INDEX "Guest_groupId_idx" ON "Guest"("groupId");
CREATE UNIQUE INDEX "RSVP_guestId_key" ON "RSVP"("guestId");

ALTER TABLE "GuestGroup" ADD CONSTRAINT "GuestGroup_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Guest" ADD CONSTRAINT "Guest_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Guest" ADD CONSTRAINT "Guest_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "GuestGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RSVP" ADD CONSTRAINT "RSVP_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
