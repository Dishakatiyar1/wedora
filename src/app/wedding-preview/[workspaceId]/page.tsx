import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import { readWebsiteDraft, websitePublicContent } from "@/lib/wedding-website";
import PublicWedding from "@/components/wedding/public-wedding";
import RouteLoading from "@/components/shared/route-loading";
import styles from "./preview.module.css";

export const metadata: Metadata = { title: "Wedding website preview | Wedora", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function WebsitePreview({ params }: { params: Promise<{ workspaceId: string }> }) {
  return <Suspense fallback={<RouteLoading title="Opening your preview" description="Loading your saved website draft." />}><PreviewContent params={params} /></Suspense>;
}

async function PreviewContent({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  await getWorkspaceAccess(workspaceId);
  const draft = await readWebsiteDraft(workspaceId);
  return <><div className={styles.bar}><span>Private preview of your saved draft</span><Link href={`/weddings/${encodeURIComponent(workspaceId)}/website`}>Back to editor</Link></div><PublicWedding content={websitePublicContent(draft)} /></>;
}
