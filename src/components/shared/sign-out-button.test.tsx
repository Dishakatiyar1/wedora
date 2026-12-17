import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut: mocks.signOut } }));

import SignOutButton from "./sign-out-button";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  mocks.signOut.mockReset();
});

describe("SignOutButton", () => {
  it("does not sign out on render or when confirmation is cancelled", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<SignOutButton />);
    expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
    expect(mocks.signOut).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
  });

  it("clears the pending label and reports a failed request", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    let finish: (value: { error: Error }) => void = () => {};
    mocks.signOut.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    render(<SignOutButton />);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByRole("button", { name: "Signing out…" })).toBeDisabled();
    finish({ error: new Error("Unavailable") });
    await waitFor(() => expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled());
    expect(screen.getByRole("alert")).toHaveTextContent(/couldn’t confirm sign-out/i);
  });
});
