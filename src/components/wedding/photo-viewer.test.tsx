import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import PhotoViewer from "./photo-viewer";

const photos = [
  { id: "one", src: "/photos/one", caption: "Wedding morning" },
  { id: "two", src: "/photos/two", caption: "Reception" },
];

const dialogMethods = ["showModal", "close"] as const;
const originalMethods = dialogMethods.map(name => Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name));
beforeAll(() => {
  for (const name of dialogMethods) {
    if (!HTMLDialogElement.prototype[name]) {
      Object.defineProperty(HTMLDialogElement.prototype, name, { configurable: true, writable: true, value() {} });
    }
  }
});
afterAll(() => {
  dialogMethods.forEach((name, index) => {
    const descriptor = originalMethods[index];
    if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
  });
});

beforeEach(() => {
  vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) { this.open = true; });
  vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  });
});
afterEach(cleanup);

describe("photo viewer", () => {
  it("replaces the previous image immediately when navigating", () => {
    render(<PhotoViewer photos={photos} />);
    fireEvent.click(screen.getByRole("button", { name: /view wedding morning/i }));
    const first = screen.getByRole("img", { name: "Wedding morning" });
    fireEvent.load(first);
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(first).not.toBeInTheDocument();
    const second = screen.getByRole("img", { name: "Reception" });
    expect(second).toHaveAttribute("src", "/photos/two");
    expect(screen.getByText("Loading photo…")).toBeInTheDocument();
    fireEvent.load(second);
    expect(screen.queryByText("Loading photo…")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByRole("img", { name: "Wedding morning" })).toHaveAttribute("src", "/photos/one");
  });

  it("supports keyboard navigation, retry and closing", () => {
    render(<PhotoViewer photos={photos} />);
    fireEvent.click(screen.getByRole("button", { name: /view wedding morning/i }));
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    fireEvent.error(screen.getByRole("img", { name: "Reception" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Photo could not be loaded");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("img", { name: "Reception" })).toHaveAttribute("src", "/photos/two");
    fireEvent.click(screen.getByRole("button", { name: "Close viewer" }));
    expect(dialog).not.toBeVisible();
  });
});
