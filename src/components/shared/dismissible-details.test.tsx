import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import DismissibleDetails from "./dismissible-details";

afterEach(cleanup);

describe("mobile navigation", () => {
  it("closes after selecting a link and supports Escape and outside clicks", () => {
    render(<><DismissibleDetails className="menu" label="Menu" trigger="Menu">
      <a href="#sign-in">Sign in</a>
    </DismissibleDetails><button>Outside</button></>);
    const summary = screen.getByLabelText("Menu");
    const details = summary.parentElement as HTMLDetailsElement;
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    fireEvent.click(screen.getByRole("link", { name: "Sign in" }));
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(details.open).toBe(false);
    expect(summary).toHaveFocus();
    fireEvent.click(summary);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect(details.open).toBe(false);
  });
});
