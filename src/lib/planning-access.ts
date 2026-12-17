import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const fail = (code: string, message: string, status: number) => NextResponse.json({ error: { code, message } }, { status });

export async function getPlanningAccess(workspaceId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return { error: fail("UNAUTHENTICATED", "Sign in to manage wedding planning.", 401) } as const;
  try {
    const membership = await prisma.membership.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: session.user.id } },
      select: { id: true, role: true, userId: true },
    });
    if (!membership) return { error: fail("WORKSPACE_NOT_FOUND", "Wedding workspace not found.", 404) } as const;
    return { membership, userId: session.user.id } as const;
  } catch (error) {
    console.error("Wedding planning access check failed:", error);
    return { error: fail("ACCESS_CHECK_FAILED", "We couldn't confirm your wedding access. Please try again.", 503) } as const;
  }
}

export { fail };
