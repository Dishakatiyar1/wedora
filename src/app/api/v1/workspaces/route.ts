import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { escapeHtml, sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getPublicAppOrigin, teamInvitationUrl } from "@/lib/app-origin";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function message(error: string, status: number, code: string) {
  return NextResponse.json({ error: { code, message: error } }, { status });
}

function workspacePersistenceError(error: unknown) {
  const prismaCode = error && typeof error === "object" && "code" in error && typeof error.code === "string"
    ? error.code
    : "";

  if (prismaCode === "P2021" || prismaCode === "P2022") {
    return message("The wedding database needs its latest migration. Run `npm run db:deploy`, then try again.", 503, "DATABASE_SCHEMA_OUTDATED");
  }
  if (["P1001", "P1002", "P2024"].includes(prismaCode)) {
    return message("Wedora can’t reach the database right now. Check the database connection and try again.", 503, "DATABASE_UNAVAILABLE");
  }
  if (prismaCode === "P2002") {
    return message("A wedding with these details already exists. Refresh the page and check your wedding list.", 409, "WORKSPACE_CONFLICT");
  }
  return message("We couldn’t save the wedding workspace. Please try again.", 500, "WORKSPACE_CREATE_FAILED");
}

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return message("Sign in to view your wedding workspaces.", 401, "UNAUTHENTICATED");
  const memberships = await prisma.membership.findMany({
    where: { userId: session.user.id },
    include: { workspace: { select: { id: true, name: true, weddingDate: true, city: true, venue: true, timezone: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: memberships.map(({ workspace, role }) => ({ ...workspace, role })) });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.emailVerified) return message("Sign in to create a wedding workspace.", 401, "UNAUTHENTICATED");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return message("Send the wedding details as valid JSON.", 400, "INVALID_JSON");
  }
  if (!body || typeof body !== "object") return message("Wedding details are required.", 400, "VALIDATION_ERROR");

  const data = body as Record<string, unknown>;
  const partnerOne = typeof data.partnerOne === "string" ? data.partnerOne.trim() : "";
  const partnerTwo = typeof data.partnerTwo === "string" ? data.partnerTwo.trim() : "";
  const dateText = typeof data.weddingDate === "string" ? data.weddingDate : "";
  const partnerEmail = typeof data.partnerEmail === "string" ? data.partnerEmail.trim().toLowerCase() : "";
  const city = typeof data.city === "string" ? data.city.trim() : "";
  const venue = typeof data.venue === "string" ? data.venue.trim() : "";

  if (partnerOne.length < 2 || partnerOne.length > 100 || partnerTwo.length < 2 || partnerTwo.length > 100) {
    return message("Enter both partner names using 2 to 100 characters.", 422, "INVALID_PARTNER_NAMES");
  }
  const parsedWeddingDate = new Date(`${dateText}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) || Number.isNaN(parsedWeddingDate.getTime()) || parsedWeddingDate.toISOString().slice(0, 10) !== dateText) {
    return message("Choose a valid wedding date.", 422, "INVALID_WEDDING_DATE");
  }
  if (!emailPattern.test(partnerEmail) || partnerEmail.length > 254) {
    return message("Enter a valid email for the Admin invitation.", 422, "INVALID_INVITATION_EMAIL");
  }
  if (partnerEmail === session.user.email.toLowerCase()) {
    return message("Use a different email for the second Admin invitation.", 422, "SELF_INVITATION");
  }
  if (city.length > 120 || venue.length > 160) {
    return message("City must be 120 characters or fewer and venue 160 characters or fewer.", 422, "LOCATION_TOO_LONG");
  }

  const appOrigin = getPublicAppOrigin(request.url);
  if (!appOrigin) return message("Invitation links are not configured. Set a secure APP_URL and try again.", 503, "APP_URL_INVALID");

  const slugBase = `${partnerOne}-${partnerTwo}`.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "wedding";
  const slug = `${slugBase}-${randomBytes(3).toString("hex")}`;
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  let workspace;
  let invitation;
  try {
    const created = await prisma.$transaction(async (tx) => {
      const wedding = await tx.weddingWorkspace.create({
        data: {
          name: `${partnerOne} & ${partnerTwo}`,
          partnerOne,
          partnerTwo,
          weddingDate: parsedWeddingDate,
          city: city || null,
          venue: venue || null,
          publicSlug: slug,
          memberships: { create: { userId: session.user.id, role: "ADMIN" } },
        },
      });
      const invite = await tx.workspaceInvitation.create({
        data: {
          workspaceId: wedding.id,
          email: partnerEmail,
          role: "ADMIN",
          tokenHash,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          invitedById: session.user.id,
        },
      });
      return { wedding, invite };
    });
    workspace = created.wedding;
    invitation = created.invite;
  } catch (error) {
    const prismaCode = error && typeof error === "object" && "code" in error ? error.code : undefined;
    console.error("Wedding workspace creation failed:", { prismaCode, error });
    return workspacePersistenceError(error);
  }

  const inviteUrl = teamInvitationUrl(appOrigin, rawToken);
  try {
    const safeName = escapeHtml(workspace.name);
    const safeUrl = escapeHtml(inviteUrl);
    await sendTransactionalEmail({
      to: partnerEmail,
      subject: `You’re invited to plan ${workspace.name} on Wedora`,
      text: `You’ve been invited as an Admin to ${workspace.name}. Accept the invitation within 7 days: ${inviteUrl}`,
      html: `<p>You’ve been invited as an Admin to <strong>${safeName}</strong> on Wedora.</p><p><a href="${safeUrl}">Accept Admin invitation</a></p><p>This invitation expires in 7 days. If you weren’t expecting it, you can ignore this email.</p>`,
    });
    await prisma.workspaceInvitation.update({ where: { id: invitation.id }, data: { deliveryStatus: "SENT" } });
    return NextResponse.json({ data: { id: workspace.id, name: workspace.name, invitation: { id: invitation.id, status: "sent" } } }, { status: 201 });
  } catch (error) {
    console.error("Admin invitation delivery failed:", error);
    return NextResponse.json({ data: { id: workspace.id, name: workspace.name, invitation: { id: invitation.id, status: "failed" } }, warning: { code: "INVITATION_EMAIL_FAILED", message: "Your wedding was created, but the Admin invitation email could not be sent. Check your email settings, then retry the invitation." } }, { status: 201 });
  }
}
