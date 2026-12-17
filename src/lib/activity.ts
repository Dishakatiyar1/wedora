import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type WorkspaceContext = { params: Promise<{ workspaceId: string }> };

// Only fixed action names and record IDs are stored. Request bodies are never logged.
export function withActivity<C extends WorkspaceContext>(action: string, handler: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    const response = await handler(request, context);
    if (!response.ok) return response;
    try {
      const params = await context.params;
      const session = await auth.api.getSession({ headers: await headers() });
      if (!session?.user?.emailVerified) return response;
      const keys = Object.entries(params).filter(([key, value]) => key !== "workspaceId" && typeof value === "string");
      let referenceId = keys.length ? String(keys[0][1]) : null;
      if (!referenceId && response.headers.get("content-type")?.includes("application/json")) {
        const payload = await response.clone().json().catch(() => null);
        if (typeof payload?.data?.id === "string") referenceId = payload.data.id;
      }
      await prisma.activityLog.create({ data: { workspaceId: params.workspaceId, actorId: session.user.id, actorName: session.user.name.slice(0, 120), action, referenceId } });
    } catch (error) {
      console.error("Activity history could not be recorded:", error);
    }
    return response;
  };
}
