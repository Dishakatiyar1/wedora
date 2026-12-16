import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import WebsiteEditor from "./website-editor";

export const metadata: Metadata = { title: "Wedding website | Wedora", robots: { index: false } };

export default async function WebsitePage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  await getWorkspaceAccess(workspaceId);
  return <WebsiteEditor workspaceId={workspaceId} />;
}
