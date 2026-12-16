import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import VendorWorkspace from "./vendor-workspace";

export const metadata: Metadata = { title: "Wedding vendors | Wedora", robots: { index: false } };

export default async function VendorsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { workspace } = await getWorkspaceAccess(workspaceId);
  return <VendorWorkspace workspaceId={workspace.id} currency={workspace.currency} />;
}
