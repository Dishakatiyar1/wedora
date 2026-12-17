import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";
import { escapeHtml, sendTransactionalEmail } from "./email";

const secret = process.env.BETTER_AUTH_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret,
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 900,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 600, max: 10 },
      "/sign-up/email": { window: 900, max: 5 },
      "/send-verification-email": { window: 900, max: 5 },
      "/request-password-reset": { window: 900, max: 5 },
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendTransactionalEmail({
        to: user.email,
        subject: "Verify your Wedora email",
        text: `Verify your email to continue to Wedora: ${url}\n\nIf you did not create this account, ignore this email.`,
        html: `<p>Verify your email to continue to Wedora.</p><p><a href="${escapeHtml(url)}">Verify email</a></p><p>If you did not create this account, ignore this email.</p>`,
      });
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const name = escapeHtml(user.name || "there");
      const safeUrl = escapeHtml(url);
      try {
        await sendTransactionalEmail({
          to: user.email,
          subject: "Reset your Wedora password",
          text: `Hello ${user.name || "there"},\n\nUse this link to reset your Wedora password: ${url}\n\nIf you did not request this, you can ignore this email.`,
          html: `<p>Hello ${name},</p><p>We received a request to reset your Wedora password.</p><p><a href="${safeUrl}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
        });
      } catch (error) {
        console.error("Password reset email delivery failed:", error);
        throw error instanceof Error
          ? error
          : new Error("Password reset email could not be delivered. Check email service configuration and try again.");
      }
    },
  },
});
