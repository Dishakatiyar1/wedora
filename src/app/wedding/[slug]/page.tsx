import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { publishedWeddingContent } from "@/lib/wedding-website";
import PublicWedding from "@/components/wedding/public-wedding";
import RouteLoading from "@/components/shared/route-loading";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Wedding celebration | Wedora", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function WeddingWebsitePage({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<RouteLoading title="Opening the celebration" description="Loading the wedding website." />}><PublishedWebsite params={params} /></Suspense>;
}

async function PublishedWebsite({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await publishedWeddingContent(slug);
  if (!content) notFound();
  const website = await prisma.weddingWebsite.findUnique({ where: { slug }, select: { workspaceId: true } });
  const albums = website ? await prisma.galleryAlbum.count({ where: { workspaceId: website.workspaceId, published: true } }) : 0;
  return <PublicWedding content={content} galleryHref={albums ? `/gallery/${slug}` : undefined} />;
}
