import { randomBytes, randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { escapeHtml, sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getPublicAppOrigin } from "@/lib/app-origin";
import { takeRateLimit } from "@/lib/rate-limit";

const accepted = () => json({ message: "If an account exists for this email, you’ll receive a reset link shortly. Check your inbox and spam folder." });

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE", message: "Send the reset request as JSON." } }, 415);
  }
  if (Number(request.headers.get("content-length") ?? 0) > 1024) {
    return json({ error: { code: "REQUEST_TOO_LARGE", message: "The reset request is too large." } }, 413);
  }
  const requestOrigin = request.headers.get("origin");
  const allowedOrigin = getPublicAppOrigin(request.url);
  if (!allowedOrigin) return json({ error: { code: "APP_URL_INVALID", message: "Password recovery is temporarily unavailable. Please try again later." } }, 503);
  if (requestOrigin && requestOrigin !== allowedOrigin) {
    return json({ error: { code: "ORIGIN_NOT_ALLOWED", message: "Refresh Wedora and submit the reset request again." } }, 403);
  }
  const forwardedIps = request.headers.get("x-forwarded-for")?.split(",");
  const ip = forwardedIps?.at(-1)?.trim()
    ?? request.headers.get("x-real-ip") ?? "unknown";
  try {
    if (!await takeRateLimit("reset-ip", ip, 6, 600)) {
      return json({ error: { code: "RATE_LIMITED", message: "Too many reset attempts. Wait a few minutes and try again." } }, 429);
    }
  } catch (error) {
    console.error("Password reset rate limit unavailable:", error);
    return json({ error: { code: "SERVICE_UNAVAILABLE", message: "Password recovery is temporarily unavailable. Please try again later." } }, 503);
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
  try {
    if (!await takeRateLimit("reset-email", email.toLowerCase(), 3, 900)) return accepted();
  } catch (error) {
    console.error("Password reset email rate limit unavailable:", error);
    return json({ error: { code: "SERVICE_UNAVAILABLE", message: "Password recovery is temporarily unavailable. Please try again later." } }, 503);
  }

  const appOrigin = allowedOrigin;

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
  if (!user) return accepted();

  const token = randomBytes(24).toString("base64url");
  const verificationId = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  try {
    await prisma.verification.create({
      data: { id: verificationId, identifier: `reset-password:${token}`, value: user.id, expiresAt },
    });
  } catch (error) {
    console.error("Password reset token could not be stored:", error);
    return accepted();
  }

  try {
    const appUrl = new URL(appOrigin);
    const authUrl = new URL(process.env.BETTER_AUTH_URL ?? appUrl.origin);
    if (authUrl.origin !== appUrl.origin) throw new Error("Password recovery URLs must share the configured application origin.");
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
    return accepted();
  } catch (error) {
    console.error("Password reset email delivery failed:", error);
    await prisma.verification.delete({ where: { id: verificationId } }).catch((cleanupError: unknown) => {
      console.error("Could not remove unused reset token:", cleanupError);
    });
    return accepted();
  }
}
