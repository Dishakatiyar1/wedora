CREATE TYPE "InvitationDeliveryStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');
CREATE TYPE "InvitationType" AS ENUM ('INITIAL_INVITATION', 'RSVP_REMINDER');

CREATE TABLE "GuestInvitationToken" (
    "id" TEXT NOT NULL,
    "guestId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GuestInvitationToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InvitationDelivery" (
    "id" TEXT NOT NULL,
    "guestId" TEXT NOT NULL,
    "tokenId" TEXT,
    "email" TEXT NOT NULL,
    "type" "InvitationType" NOT NULL DEFAULT 'INITIAL_INVITATION',
    "status" "InvitationDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "providerMessageId" TEXT,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),
    CONSTRAINT "InvitationDelivery_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GuestInvitationToken_tokenHash_key" ON "GuestInvitationToken"("tokenHash");
CREATE INDEX "GuestInvitationToken_guestId_expiresAt_revokedAt_idx" ON "GuestInvitationToken"("guestId", "expiresAt", "revokedAt");
CREATE UNIQUE INDEX "GuestInvitationToken_guestId_active_key" ON "GuestInvitationToken"("guestId") WHERE "revokedAt" IS NULL;
CREATE INDEX "InvitationDelivery_guestId_createdAt_idx" ON "InvitationDelivery"("guestId", "createdAt");
CREATE INDEX "InvitationDelivery_status_createdAt_idx" ON "InvitationDelivery"("status", "createdAt");

ALTER TABLE "GuestInvitationToken" ADD CONSTRAINT "GuestInvitationToken_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvitationDelivery" ADD CONSTRAINT "InvitationDelivery_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvitationDelivery" ADD CONSTRAINT "InvitationDelivery_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "GuestInvitationToken"("id") ON DELETE SET NULL ON UPDATE CASCADE;
