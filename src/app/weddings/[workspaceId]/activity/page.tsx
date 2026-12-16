import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import ActivityHistory from "./activity-history";

export const metadata: Metadata = { title: "Activity history | Wedora", robots: { index: false } };
export default async function ActivityPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { workspace } = await getWorkspaceAccess(workspaceId);
  return <ActivityHistory workspaceId={workspaceId} timeZone={workspace.timezone} />;
}
