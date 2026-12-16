import { Suspense, type ReactNode } from "react";
import { getWorkspaceAccess } from "@/lib/workspace-access";
import { WorkspaceShell } from "./workspace-shell";
import LoadingWorkspacePage from "./loading";

type Props = { children: ReactNode; params: Promise<{ workspaceId: string }> };

export default function WorkspaceLayout(props: Props) {
  return <Suspense fallback={null}><WorkspaceFrame {...props} /></Suspense>;
}
async function WorkspaceFrame({ children, params }: Props) {
  const { workspaceId } = await params;
  const { session, workspace, couple } = await getWorkspaceAccess(workspaceId);
  return <WorkspaceShell workspaceId={workspace.id} couple={couple} userName={session.user.name || session.user.email} userEmail={session.user.email} role={workspace.memberships[0]?.role === "ADMIN" ? "ADMIN" : "MANAGER"}>
    <Suspense fallback={<LoadingWorkspacePage />}>{children}</Suspense>
  </WorkspaceShell>;
}

