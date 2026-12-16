CREATE TYPE "VendorCategory" AS ENUM ('PHOTOGRAPHER', 'CATERER', 'DECORATOR', 'MAKEUP_ARTIST', 'VENUE', 'DJ', 'MEHENDI_ARTIST', 'OTHER');
CREATE TYPE "VendorBookingStatus" AS ENUM ('SHORTLISTED', 'CONTACTED', 'NEGOTIATING', 'BOOKED', 'REJECTED');

CREATE TABLE "Vendor" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" "VendorCategory" NOT NULL,
  "city" TEXT NOT NULL,
  "description" TEXT,
  "contactEmail" TEXT,
  "phone" TEXT,
  "website" TEXT,
  "portfolioUrl" TEXT,
  "startingPrice" DECIMAL(14,2),
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Vendor_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Vendor_price_check" CHECK ("startingPrice" IS NULL OR "startingPrice" >= 0)
);

CREATE TABLE "WorkspaceVendor" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "vendorId" TEXT,
  "name" TEXT NOT NULL,
  "category" "VendorCategory" NOT NULL,
  "city" TEXT,
  "description" TEXT,
  "contactEmail" TEXT,
  "phone" TEXT,
  "website" TEXT,
  "portfolioUrl" TEXT,
  "status" "VendorBookingStatus" NOT NULL DEFAULT 'SHORTLISTED',
  "favorite" BOOLEAN NOT NULL DEFAULT false,
  "quotedPrice" DECIMAL(14,2),
  "finalPrice" DECIMAL(14,2),
  "notes" TEXT,
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkspaceVendor_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WorkspaceVendor_price_check" CHECK (("quotedPrice" IS NULL OR "quotedPrice" >= 0) AND ("finalPrice" IS NULL OR "finalPrice" >= 0))
);

ALTER TABLE "Expense" ADD COLUMN "workspaceVendorId" TEXT;
CREATE INDEX "Vendor_published_category_city_idx" ON "Vendor"("published", "category", "city");
CREATE UNIQUE INDEX "WorkspaceVendor_workspaceId_vendorId_key" ON "WorkspaceVendor"("workspaceId", "vendorId");
CREATE INDEX "WorkspaceVendor_workspaceId_archivedAt_status_idx" ON "WorkspaceVendor"("workspaceId", "archivedAt", "status");
CREATE INDEX "WorkspaceVendor_workspaceId_category_idx" ON "WorkspaceVendor"("workspaceId", "category");
CREATE INDEX "Expense_workspaceVendorId_idx" ON "Expense"("workspaceVendorId");
ALTER TABLE "WorkspaceVendor" ADD CONSTRAINT "WorkspaceVendor_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkspaceVendor" ADD CONSTRAINT "WorkspaceVendor_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_workspaceVendorId_fkey" FOREIGN KEY ("workspaceVendorId") REFERENCES "WorkspaceVendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
