import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: { current: "/sign-in" },
  router: { replace: vi.fn(), refresh: vi.fn() },
  signIn: vi.fn(),
  signUp: vi.fn(),
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname.current, useRouter: () => mocks.router }));
vi.mock("@/lib/auth-client", () => ({
  authClient: {
    signIn: { email: mocks.signIn },
    signUp: { email: mocks.signUp },
    requestPasswordReset: mocks.requestPasswordReset,
    resetPassword: mocks.resetPassword,
  },
}));

import AuthForm from "./auth-form";
import ResetPasswordForm from "./reset-password-form";
import PasswordInput from "./password-input";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

beforeEach(() => {
  mocks.pathname.current = "/sign-in";
  mocks.router.replace.mockReset();
  mocks.router.refresh.mockReset();
  mocks.signIn.mockResolvedValue({ data: { user: { id: "user-1" } } });
  mocks.signUp.mockResolvedValue({ data: { user: { id: "user-1" } } });
  mocks.requestPasswordReset.mockResolvedValue({ data: {} });
  mocks.resetPassword.mockResolvedValue({ data: {} });
});

describe("sign-in form", () => {
  it("submits valid credentials and routes to the workspace resolver", async () => {
    const user = userEvent.setup();
    render(<AuthForm mode="sign-in" />);
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(mocks.router.replace).toHaveBeenCalledWith("/weddings"));
    expect(mocks.signIn).toHaveBeenCalledWith({ email: "person@example.com", password: "correct-password", callbackURL: "/weddings" });
  });

  it("disables repeat submission and announces the loading state", async () => {
    let finishSignIn: (value: { data: { user: { id: string } } }) => void = () => {};
    mocks.signIn.mockReturnValueOnce(new Promise((resolve) => { finishSignIn = resolve; }));
    const user = userEvent.setup();
    render(<AuthForm mode="sign-in" />);
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(screen.getByRole("button", { name: /signing you in/i })).toBeDisabled();
    finishSignIn({ data: { user: { id: "user-1" } } });
    await waitFor(() => expect(mocks.router.replace).toHaveBeenCalledWith("/weddings"));
  });

  it("shows a useful error for invalid credentials", async () => {
    mocks.signIn.mockResolvedValueOnce({ error: new Error("Invalid email or password") });
    const user = userEvent.setup();
    render(<AuthForm mode="sign-in" />);
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/don’t match/i);
  });

  it("uses a safe return path after sign-in", async () => {
    window.history.replaceState({}, "", "/sign-in?returnTo=%2Finvitations%2Faccept");
    const user = userEvent.setup();
    render(<AuthForm mode="sign-in" />);
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => expect(mocks.router.replace).toHaveBeenCalledWith("/invitations/accept"));
  });

  it("explains how to verify an existing account", async () => {
    mocks.signIn.mockResolvedValueOnce({ error: { code: "EMAIL_NOT_VERIFIED", status: 403 } });
    const user = userEvent.setup();
    render(<AuthForm mode="sign-in" />);
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/verify your email/i);
  });

  it("preserves the invitation when switching to registration", async () => {
    window.history.replaceState({}, "", "/sign-in?returnTo=%2Finvitations%2Faccept%3Ftoken%3Dabc");
    const user = userEvent.setup();
    render(<AuthForm mode="sign-in" />);
    await user.click(screen.getByRole("link", { name: /create an account/i }));
    expect(mocks.router.replace).toHaveBeenCalledWith("/sign-up?returnTo=%2Finvitations%2Faccept%3Ftoken%3Dabc");
  });
});

describe("sign-up form", () => {
  it("submits valid details", async () => {
    const user = userEvent.setup();
    render(<AuthForm mode="sign-up" />);
    await user.type(screen.getByLabelText("Your name"), "Aanya Sharma");
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "strong-password");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await screen.findByText(/check your inbox for a verification link/i);
    expect(mocks.signUp).toHaveBeenCalledWith({ name: "Aanya Sharma", email: "person@example.com", password: "strong-password", callbackURL: "/weddings" });
  });

  it("maps duplicate email errors to an actionable message", async () => {
    mocks.signUp.mockResolvedValueOnce({ error: new Error("User already exists") });
    const user = userEvent.setup();
    render(<AuthForm mode="sign-up" />);
    await user.type(screen.getByLabelText("Your name"), "Aanya Sharma");
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "strong-password");
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/already uses this email/i);
  });

  it("rejects too-short names before calling the auth API", async () => {
    const user = userEvent.setup();
    render(<AuthForm mode="sign-up" />);
    await user.type(screen.getByLabelText("Your name"), "A");
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.type(screen.getByLabelText("Password"), "strong-password");
    const form = screen.getByRole("button", { name: /create account/i }).closest("form");
    fireEvent.submit(form!);
    expect(await screen.findByRole("alert")).toHaveTextContent(/2 to 100 characters/i);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });
});

describe("forgot-password form", () => {
  it("shows an unknown-email error and does not claim a link was sent", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: { code: "EMAIL_NOT_FOUND", message: "We couldn’t find an account with that email." } }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<AuthForm mode="forgot-password" />);
    await user.type(screen.getByLabelText("Email address"), "missing@example.com");
    await user.click(screen.getByRole("button", { name: /send reset link/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn’t find an account/i);
    expect(mocks.requestPasswordReset).not.toHaveBeenCalled();
  });

  it("shows completion only when the synchronous reset API accepts delivery", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: "The reset email was accepted by Gmail." }),
    }));
    const user = userEvent.setup();
    render(<AuthForm mode="forgot-password" />);
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("button", { name: /send reset link/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/accepted by Gmail/i);
  });

  it("surfaces provider failures and keeps the form available for retry", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: { code: "EMAIL_DELIVERY_FAILED", message: "Gmail rejected the reset email." } }),
    }));
    const user = userEvent.setup();
    render(<AuthForm mode="forgot-password" />);
    await user.type(screen.getByLabelText("Email address"), "person@example.com");
    await user.click(screen.getByRole("button", { name: /send reset link/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Gmail rejected/i);
    expect(screen.getByRole("button", { name: /send reset link/i })).toBeInTheDocument();
  });
});

describe("reset-password form", () => {
  it("rejects mismatched passwords before calling Better Auth", async () => {
    const user = userEvent.setup();
    render(<ResetPasswordForm token="valid-token" />);
    await user.type(screen.getByLabelText("New password"), "strong-password");
    await user.type(screen.getByLabelText("Confirm new password"), "different-password");
    await user.click(screen.getByRole("button", { name: /update password/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/passwords do not match/i);
    expect(mocks.resetPassword).not.toHaveBeenCalled();
  });

  it("updates the password when both entries match", async () => {
    const user = userEvent.setup();
    render(<ResetPasswordForm token="valid-token" />);
    await user.type(screen.getByLabelText("New password"), "strong-password");
    await user.type(screen.getByLabelText("Confirm new password"), "strong-password");
    await user.click(screen.getByRole("button", { name: /update password/i }));

    await screen.findByText(/your password has been updated/i);
    expect(mocks.resetPassword).toHaveBeenCalledWith({ newPassword: "strong-password", token: "valid-token" });
  });

  it("provides a recovery link when the token is missing", () => {
    render(<ResetPasswordForm token="" />);
    expect(screen.getByRole("alert")).toHaveTextContent(/missing its token/i);
    expect(screen.getByRole("link", { name: /request a new link/i })).toHaveAttribute("href", "/forgot-password");
  });
});

describe("password visibility control", () => {
  it("toggles between masked and visible password text", async () => {
    const user = userEvent.setup();
    render(<PasswordInput label="Password" name="password" autoComplete="current-password" />);
    const password = screen.getByLabelText("Password") as HTMLInputElement;
    expect(password.type).toBe("password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password.type).toBe("text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password.type).toBe("password");
  });
});
