import "server-only";

/** Return the configured public origin for links sent by email. */
export function getPublicAppOrigin(requestUrl?: string): string | null {
  const configured = process.env.APP_URL?.trim();
  if (!configured && process.env.NODE_ENV === "production") return null;
  try {
    const fallback = requestUrl ? new URL(requestUrl) : new URL("http://localhost:3000");
    const url = new URL(configured || (
      ["localhost", "127.0.0.1", "[::1]"].includes(fallback.hostname)
        ? fallback.origin : "http://localhost:3000"
    ));
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.username || url.password || (url.protocol !== "https:" && !(local && process.env.NODE_ENV !== "production" && url.protocol === "http:"))) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function teamInvitationUrl(origin: string, token: string) {
  const url = new URL("/invitations/accept", origin);
  url.searchParams.set("token", token);
  return url.toString();
}
