import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import GuestDirectory from "./guest-directory";

export const metadata: Metadata = { title: "Guest list | Wedora", robots: { index: false } };

export default async function GuestsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { couple } = await getWorkspaceAccess(workspaceId);
  return <GuestDirectory workspaceId={workspaceId} couple={couple} />;
}
