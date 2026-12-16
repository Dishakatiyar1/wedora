import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import InvitationsPage from "./invitations";

export const metadata: Metadata = { title: "Wedding invitations | Wedora", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { workspace, couple } = await getWorkspaceAccess(workspaceId);
  return <InvitationsPage workspaceId={workspace.id} couple={couple} />;
}
