CREATE TABLE "WeddingWebsite" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "introduction" TEXT,
  "showVenue" BOOLEAN NOT NULL DEFAULT false,
  "contactText" TEXT,
  "livestreamUrl" TEXT,
  "livestreamVisible" BOOLEAN NOT NULL DEFAULT false,
  "publishedContent" JSONB,
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WeddingWebsite_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "WebsiteEvent" (
  "websiteId" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  CONSTRAINT "WebsiteEvent_pkey" PRIMARY KEY ("websiteId", "eventId")
);
CREATE TABLE "WebsiteAnnouncement" (
  "id" TEXT NOT NULL,
  "websiteId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "visible" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WebsiteAnnouncement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WeddingWebsite_workspaceId_key" ON "WeddingWebsite"("workspaceId");
CREATE UNIQUE INDEX "WeddingWebsite_slug_key" ON "WeddingWebsite"("slug");
CREATE INDEX "WebsiteEvent_eventId_idx" ON "WebsiteEvent"("eventId");
CREATE INDEX "WebsiteAnnouncement_websiteId_createdAt_idx" ON "WebsiteAnnouncement"("websiteId", "createdAt");
ALTER TABLE "WeddingWebsite" ADD CONSTRAINT "WeddingWebsite_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebsiteEvent" ADD CONSTRAINT "WebsiteEvent_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "WeddingWebsite"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebsiteEvent" ADD CONSTRAINT "WebsiteEvent_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WebsiteAnnouncement" ADD CONSTRAINT "WebsiteAnnouncement_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "WeddingWebsite"("id") ON DELETE CASCADE ON UPDATE CASCADE;
