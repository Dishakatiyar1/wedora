import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { publishedWeddingContent } from "@/lib/wedding-website";
import PublicWedding from "@/components/wedding/public-wedding";
import RouteLoading from "@/components/shared/route-loading";

export const metadata: Metadata = { title: "Wedding celebration | Wedora", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function WeddingWebsitePage({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<RouteLoading title="Opening the celebration" description="Loading the wedding website." />}><PublishedWebsite params={params} /></Suspense>;
}

async function PublishedWebsite({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await publishedWeddingContent(slug);
  if (!content) notFound();
  return <PublicWedding content={content} />;
}
