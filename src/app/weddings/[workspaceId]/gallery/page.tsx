import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import GalleryWorkspace from "./gallery-workspace";

export const metadata: Metadata = { title: "Wedding gallery | Wedora", robots: { index: false } };
export default async function GalleryPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  await getWorkspaceAccess(workspaceId);
  return <GalleryWorkspace workspaceId={workspaceId} />;
}
