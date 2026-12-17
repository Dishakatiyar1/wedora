import { withActivity } from "@/lib/activity";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function error(message: string, status: number, code: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

async function originalDELETE(_request: Request, context: RouteContext<"/api/v1/workspaces/[workspaceId]/members/[membershipId]">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return error("Sign in to manage wedding members.", 401, "UNAUTHENTICATED");
  const { workspaceId, membershipId } = await context.params;

  const actor = await prisma.membership.findFirst({ where: { workspaceId, userId: session.user.id } });
  if (!actor) return error("Wedding workspace not found.", 404, "WORKSPACE_NOT_FOUND");
  if (actor.role !== "ADMIN") return error("Only a wedding Admin can remove members.", 403, "ADMIN_REQUIRED");

  try {
    await prisma.$transaction(async (tx) => {
      const currentActor = await tx.membership.findFirst({ where: { workspaceId, userId: session.user.id } });
      if (!currentActor || currentActor.role !== "ADMIN") throw new MembershipAccessError();
      const target = await tx.membership.findFirst({ where: { id: membershipId, workspaceId } });
      if (!target) throw new MembershipMissingError();
      if (target.role === "ADMIN") throw new AdminRemovalDisabledError();
      await tx.membership.delete({ where: { id: target.id } });
    }, { isolationLevel: "Serializable" });
  } catch (caught) {
    if (caught instanceof MembershipAccessError) return error("Only a wedding Admin can remove members.", 403, "ADMIN_REQUIRED");
    if (caught instanceof MembershipMissingError) return error("Wedding member not found.", 404, "MEMBERSHIP_NOT_FOUND");
    if (caught instanceof AdminRemovalDisabledError) return error("Admin accounts can’t be removed from the wedding team. Admins can remove Managers only.", 409, "ADMIN_REMOVAL_DISABLED");
    if (caught && typeof caught === "object" && "code" in caught && caught.code === "P2034") {
      return error("Another member change happened at the same time. Refresh the page and try again.", 409, "MEMBERSHIP_CHANGED");
    }
    console.error("Wedding member removal failed:", caught);
    return error("We couldn’t remove this member. Please try again.", 500, "MEMBER_REMOVE_FAILED");
  }

  return new NextResponse(null, { status: 204 });
}

class MembershipAccessError extends Error {}
class MembershipMissingError extends Error {}
class AdminRemovalDisabledError extends Error {}

export const DELETE = withActivity('Team member removed', originalDELETE);
