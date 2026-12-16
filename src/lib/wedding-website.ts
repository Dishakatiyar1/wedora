import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type PublicWeddingContent = {
  couple: string;
  weddingDate: string | null;
  timeZone: string;
  venue: string | null;
  introduction: string | null;
  contactText: string | null;
  events: { id: string; name: string; startsAt: string; endsAt: string | null; venue: string | null; description: string | null }[];
  announcements: { id: string; title: string; body: string }[];
  youtubeId: string | null;
};

export function youtubeVideoId(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.split("/")[1];
    else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      id = parts[0] === "watch" ? url.searchParams.get("v") : ["embed", "live", "shorts"].includes(parts[0]) ? parts[1] : null;
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

export async function ensureWeddingWebsite(workspaceId: string) {
  return prisma.weddingWebsite.upsert({ where: { workspaceId }, update: {}, create: { workspaceId, slug: `w-${randomBytes(16).toString("hex")}` } });
}

export async function readWebsiteDraft(workspaceId: string) {
  await ensureWeddingWebsite(workspaceId);
  return prisma.weddingWebsite.findUniqueOrThrow({
    where: { workspaceId },
    include: {
      workspace: { select: { name: true, partnerOne: true, partnerTwo: true, weddingDate: true, city: true, venue: true, timezone: true } },
      events: { where: { event: { workspaceId } }, include: { event: true } },
      announcements: { orderBy: { createdAt: "asc" } },
    },
  });
}

export function websitePublicContent(draft: Awaited<ReturnType<typeof readWebsiteDraft>>): PublicWeddingContent {
  const workspace = draft.workspace;
  return {
    couple: workspace.partnerOne && workspace.partnerTwo ? `${workspace.partnerOne} & ${workspace.partnerTwo}` : workspace.name,
    weddingDate: workspace.weddingDate?.toISOString().slice(0, 10) ?? null,
    timeZone: workspace.timezone,
    venue: draft.showVenue ? [workspace.venue, workspace.city].filter(Boolean).join(", ") || null : null,
    introduction: draft.introduction,
    contactText: draft.contactText,
    events: draft.events.map(({ event }) => ({ id: event.id, name: event.name, startsAt: event.startsAt.toISOString(), endsAt: event.endsAt?.toISOString() ?? null, venue: draft.showVenue ? [event.venue, event.location].filter(Boolean).join(", ") || null : null, description: event.description })).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    announcements: draft.announcements.filter((item) => item.visible).map(({ id, title, body }) => ({ id, title, body })),
    youtubeId: draft.livestreamVisible ? youtubeVideoId(draft.livestreamUrl) : null,
  };
}

export async function publishedWeddingContent(slug: string): Promise<PublicWeddingContent | null> {
  if (!/^w-[a-f0-9]{32}$/.test(slug)) return null;
  const website = await prisma.weddingWebsite.findUnique({ where: { slug }, select: { publishedAt: true, publishedContent: true } });
  return website?.publishedAt && website.publishedContent ? website.publishedContent as unknown as PublicWeddingContent : null;
}
