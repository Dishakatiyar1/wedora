import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const attempts = new Map<string, { count: number; resetAt: number }>();

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE", message: "Send the email check as JSON." } }, 415);
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 1024) {
    return json({ error: { code: "REQUEST_TOO_LARGE", message: "The email check request is too large." } }, 413);
  }

  const requestOrigin = request.headers.get("origin");
  const allowedOrigin = new URL(process.env.APP_URL ?? request.nextUrl.origin).origin;
  if (requestOrigin && requestOrigin !== allowedOrigin) {
    return json({ error: { code: "ORIGIN_NOT_ALLOWED", message: "Refresh Wedora and check the email again." } }, 403);
  }
  const forwardedIps = request.headers.get("x-forwarded-for")?.split(",");
  const ip = forwardedIps?.at(-1)?.trim()
    ?? request.headers.get("x-real-ip") ?? "unknown";
  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
  const current = attempts.get(ip);
  if (current && current.count >= MAX_ATTEMPTS && current.resetAt > now) {
    return json({ error: { code: "RATE_LIMITED", message: "Too many email checks. Wait a few minutes and try again." } }, 429);
  }
  attempts.set(ip, current && current.resetAt > now
    ? { ...current, count: current.count + 1 }
    : { count: 1, resetAt: now + WINDOW_MS });

  let rawBody: string;
  try { rawBody = await request.text(); } catch {
    return json({ error: { code: "INVALID_JSON", message: "The request was not valid. Refresh the page and try again." } }, 400);
  }
  if (rawBody.length > 1024) {
    return json({ error: { code: "REQUEST_TOO_LARGE", message: "The email check request is too large." } }, 413);
  }
  let body: unknown;
  try { body = JSON.parse(rawBody); } catch {
    return json({ error: { code: "INVALID_JSON", message: "The request was not valid. Refresh the page and try again." } }, 400);
  }
  const email = body && typeof body === "object" && "email" in body && typeof body.email === "string"
    ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: { code: "INVALID_EMAIL", message: "Enter a valid email address." } }, 400);
  }

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) return json({ error: { code: "EMAIL_NOT_FOUND", message: "We couldn’t find an account with that email. Check the address or create an account." } }, 404);
    return json({ valid: true });
  } catch (error) {
    console.error("Password reset email lookup failed:", error);
    return json({ error: { code: "LOOKUP_UNAVAILABLE", message: "We couldn’t check that email right now. Please try again shortly." } }, 503);
  }
}
