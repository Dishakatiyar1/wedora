import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/app/(auth)/auth-errors";

describe("authErrorMessage", () => {
  it("explains connectivity failures", () => {
    expect(authErrorMessage(new Error("Failed to fetch"), "sign-in")).toMatch(/internet connection/i);
  });

  it("explains throttling", () => {
    expect(authErrorMessage({ message: "Too many requests" }, "forgot-password")).toMatch(/wait a few minutes/i);
  });

  it("directs duplicate signups to sign in or reset", () => {
    expect(authErrorMessage(new Error("Email already exists"), "sign-up")).toMatch(/Sign in or reset/i);
  });

  it("does not reveal duplicate-account detail outside signup", () => {
    expect(authErrorMessage(new Error("Email already exists"), "sign-in")).toMatch(/couldn’t complete/i);
  });

  it("explains incorrect login credentials", () => {
    expect(authErrorMessage(new Error("Invalid email or password"), "sign-in")).toMatch(/don’t match/i);
  });

  it("explains unknown reset accounts", () => {
    expect(authErrorMessage(new Error("EMAIL_NOT_FOUND"), "forgot-password")).toMatch(/couldn’t find an account/i);
  });

  it("explains Gmail app-password configuration failures", () => {
    expect(authErrorMessage(new Error("GMAIL_APP_PASSWORD is missing"), "forgot-password")).toMatch(/Google App Password/i);
  });

  it("explains missing Resend configuration", () => {
    expect(authErrorMessage(new Error("Resend is not configured. Add a valid key."), "forgot-password")).toMatch(/RESEND_API_KEY/i);
  });

  it("explains expired reset links", () => {
    expect(authErrorMessage(new Error("Reset token expired"), "reset-password")).toMatch(/invalid or has expired/i);
  });

  it("uses a safe contextual fallback for unknown failures", () => {
    expect(authErrorMessage(null, "sign-up")).toMatch(/couldn’t create your account/i);
  });
});
