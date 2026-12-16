import type { Metadata } from "next";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import BudgetTasks from "./budget-tasks";

export const metadata: Metadata = { title: "Budget & tasks | Wedora", robots: { index: false } };

export default async function BudgetPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { workspace } = await getWorkspaceAccess(workspaceId);
  return <BudgetTasks workspaceId={workspace.id} currency={workspace.currency} timeZone={workspace.timezone} />;
}
