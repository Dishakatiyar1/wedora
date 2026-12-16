import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { escapeHtml } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export function createGuestInvitationToken() {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  return { rawToken, tokenHash };
}

export function hashGuestInvitationToken(rawToken: string) {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function isGuestInvitationTokenShape(value: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}

export async function findActiveGuestInvitation(rawToken: string) {
  if (!isGuestInvitationTokenShape(rawToken)) return null;
  return prisma.guestInvitationToken.findFirst({
    where: { tokenHash: hashGuestInvitationToken(rawToken), revokedAt: null, expiresAt: { gt: new Date() }, guest: { archivedAt: null } },
    select: {
      id: true,
      guest: {
        select: {
          id: true,
          workspaceId: true,
          fullName: true,
          partySize: true,
          rsvp: { select: { status: true, additionalGuestCount: true, message: true, respondedAt: true } },
          workspace: { select: { name: true, partnerOne: true, partnerTwo: true, weddingDate: true, timezone: true, venue: true, city: true } },
        },
      },
    },
  });
}

export function makeGuestInvitationEmail(input: {
  guestName: string;
  coupleName: string;
  weddingDate: Date | null;
  timezone: string;
  venue: string | null;
  city: string | null;
  url: string;
}) {
  const couple = input.coupleName.trim() || "your hosts";
  const guest = input.guestName.trim() || "Guest";
  const date = input.weddingDate
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: input.timezone }).format(input.weddingDate)
    : "Details to follow";
  const location = [input.venue, input.city].filter(Boolean).join(", ");
  const safeGuest = escapeHtml(guest);
  const safeCouple = escapeHtml(couple);
  const safeDate = escapeHtml(date);
  const safeLocation = escapeHtml(location);
  const safeUrl = escapeHtml(input.url);
  const subject = `You're invited to celebrate ${couple.replace(/[\r\n]+/g, " ")}`;
  return {
    subject,
    text: `Dear ${guest},\n\n${couple} would love you to celebrate with them.\n\nDate: ${date}${location ? `\nPlace: ${location}` : ""}\n\nPlease let us know if you can come: ${input.url}\n\nThis personal RSVP link is private. If it expires, ask your hosts for another.`,
    html: `<div style="margin:0;background:#f7f5ef;padding:32px 14px;font-family:Arial,Helvetica,sans-serif;color:#343b35"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e8e5dc;border-radius:12px;overflow:hidden"><div style="padding:23px 28px;border-bottom:1px solid #eeece5;font-family:Georgia,serif;font-size:24px;font-weight:bold">✳ wedora</div><div style="padding:35px 30px 32px;text-align:center"><p style="margin:0 0 9px;color:#737a6c;font-size:11px;letter-spacing:2px;font-weight:bold">A WEDDING INVITATION</p><h1 style="margin:0 0 14px;font:500 31px Georgia,serif;color:#30362f">Dear ${safeGuest},</h1><p style="margin:0 auto 20px;max-width:410px;color:#5f645d;font-size:15px;line-height:1.65"><strong style="color:#343b35">${safeCouple}</strong> would love you to celebrate with them.</p><div style="margin:0 auto 22px;padding:15px;border:1px solid #e8e5dc;border-radius:8px;background:#fbfaf7;text-align:left"><p style="margin:0 0 7px;color:#3d423c;font-size:14px"><strong>Date</strong> · ${safeDate}</p>${safeLocation ? `<p style="margin:0;color:#3d423c;font-size:14px"><strong>Place</strong> · ${safeLocation}</p>` : ""}</div><a href="${safeUrl}" style="display:inline-block;padding:13px 21px;border-radius:7px;background:#343b35;color:#fff;text-decoration:none;font-size:14px;font-weight:bold">View invitation & RSVP</a><p style="margin:20px 0 0;color:#797d75;font-size:12px;line-height:1.6">This personal RSVP link is private. If it expires, ask your hosts for another. If you weren’t expecting this email, you can ignore it.</p></div></div><p style="margin:14px auto 0;max-width:560px;color:#85877f;text-align:center;font-size:11px">A thoughtful place to plan, together · Wedora</p></div>`,
  };
}
