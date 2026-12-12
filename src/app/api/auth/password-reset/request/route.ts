import { randomBytes, randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { escapeHtml, sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 6;
const attempts = new Map<string, { count: number; resetAt: number }>();

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function takeAttempt(ip: string) {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.resetAt <= now) attempts.delete(key);
  const entry = attempts.get(ip);
  if (entry && entry.count >= MAX_ATTEMPTS && entry.resetAt > now) return false;
  attempts.set(ip, entry && entry.resetAt > now
    ? { ...entry, count: entry.count + 1 }
    : { count: 1, resetAt: now + WINDOW_MS });
  return true;
}

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE", message: "Send the reset request as JSON." } }, 415);
  }
  if (Number(request.headers.get("content-length") ?? 0) > 1024) {
    return json({ error: { code: "REQUEST_TOO_LARGE", message: "The reset request is too large." } }, 413);
  }
  const requestOrigin = request.headers.get("origin");
  const allowedOrigin = new URL(process.env.APP_URL ?? request.nextUrl.origin).origin;
  if (requestOrigin && requestOrigin !== allowedOrigin) {
    return json({ error: { code: "ORIGIN_NOT_ALLOWED", message: "Refresh Wedora and submit the reset request again." } }, 403);
  }
  const forwardedIps = request.headers.get("x-forwarded-for")?.split(",");
  const ip = forwardedIps?.at(-1)?.trim()
    ?? request.headers.get("x-real-ip") ?? "unknown";
  if (!takeAttempt(ip)) {
    return json({ error: { code: "RATE_LIMITED", message: "Too many reset attempts. Wait a few minutes and try again." } }, 429);
  }

  let rawBody: string;
  try { rawBody = await request.text(); } catch {
    return json({ error: { code: "INVALID_JSON", message: "The request was not valid. Refresh the page and try again." } }, 400);
  }
  if (rawBody.length > 1024) {
    return json({ error: { code: "REQUEST_TOO_LARGE", message: "The reset request is too large." } }, 413);
  }
  let body: unknown;
  try { body = JSON.parse(rawBody); } catch {
    return json({ error: { code: "INVALID_JSON", message: "The request was not valid. Refresh the page and try again." } }, 400);
  }
  const email = body && typeof body === "object" && "email" in body && typeof body.email === "string"
    ? body.email.trim() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: { code: "INVALID_EMAIL", message: "Enter a valid email address." } }, 400);
  }

  let user;
  try {
    user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, name: true, email: true },
    });
  } catch (error) {
    console.error("Password reset account lookup failed:", error);
    return json({ error: { code: "LOOKUP_UNAVAILABLE", message: "We couldn’t check that email right now. Please try again shortly." } }, 503);
  }
  if (!user) {
    return json({ error: { code: "EMAIL_NOT_FOUND", message: "We couldn’t find an account with that email. Check the address or create an account." } }, 404);
  }

  const token = randomBytes(24).toString("base64url");
  const verificationId = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  try {
    await prisma.verification.create({
      data: { id: verificationId, identifier: `reset-password:${token}`, value: user.id, expiresAt },
    });
  } catch (error) {
    console.error("Password reset token could not be stored:", error);
    return json({ error: { code: "TOKEN_CREATION_FAILED", message: "We couldn’t prepare a reset link right now. Please try again." } }, 503);
  }

  try {
    const appUrl = new URL(process.env.APP_URL ?? "http://localhost:3000");
    const authUrl = new URL(process.env.BETTER_AUTH_URL ?? appUrl.origin);
    let authPath = authUrl.pathname.replace(/\/+$/, "");
    if (!authPath.endsWith("/api/auth")) authPath = `${authPath}/api/auth`;
    const callbackURL = new URL("/reset-password", appUrl.origin).toString();
    const resetUrl = `${authUrl.origin}${authPath}/reset-password/${token}?callbackURL=${encodeURIComponent(callbackURL)}`;
    const name = user.name || "there";
    await sendTransactionalEmail({
      to: user.email,
      subject: "Reset your Wedora password",
      text: `Hello ${name},\n\nUse this link to reset your Wedora password: ${resetUrl}\n\nThis link expires in one hour. If you did not request this, you can ignore this email.`,
      html: `<p>Hello ${escapeHtml(name)},</p><p>We received a request to reset your Wedora password.</p><p><a href="${escapeHtml(resetUrl)}">Reset your password</a></p><p>This link expires in one hour. If you did not request this, you can ignore this email.</p>`,
    });
    return json({ message: "The reset email was accepted by Gmail. Check your inbox and spam folder." });
  } catch (error) {
    console.error("Password reset email delivery failed:", error);
    await prisma.verification.delete({ where: { id: verificationId } }).catch((cleanupError: unknown) => {
      console.error("Could not remove unused reset token:", cleanupError);
    });
    const detail = error instanceof Error ? error.message : "Unknown email delivery error.";
    const provider = process.env.EMAIL_PROVIDER ?? "gmail";
    const isGmail = provider === "gmail";
    const isConfigError = isGmail
      ? /GMAIL_USER|GMAIL_APP_PASSWORD/.test(detail)
      : /RESEND_API_KEY|EMAIL_FROM_ADDRESS/.test(detail);
    return json({
      error: {
        code: isConfigError ? "EMAIL_NOT_CONFIGURED" : "EMAIL_DELIVERY_FAILED",
        message: isConfigError
          ? isGmail
            ? "Gmail sending is not set up yet. Add your Google App Password to .env, then restart the app."
            : "Resend is not configured. Add a valid RESEND_API_KEY and EMAIL_FROM_ADDRESS to .env, then restart the app."
          : isGmail
            ? "Gmail rejected the reset email. Check the Gmail address and App Password in .env, then try again."
            : detail,
      },
    }, isConfigError ? 503 : 502);
  }
}
