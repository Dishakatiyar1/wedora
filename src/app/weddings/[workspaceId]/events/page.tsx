import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import EventsManager from "./events-manager";

export const metadata: Metadata = { title: "Wedding events | Wedora", robots: { index: false } };

export default async function EventsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { workspace } = await getWorkspaceAccess(workspaceId);
  return <EventsManager workspaceId={workspace.id} timeZone={workspace.timezone} />;
}
