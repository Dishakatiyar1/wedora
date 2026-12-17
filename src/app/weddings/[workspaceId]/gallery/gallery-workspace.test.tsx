import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import GalleryWorkspace from "./gallery-workspace";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("gallery album filter", () => {
  it("filters albums with the labelled selector and restores all albums", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: {
      albums: [
        { id: "mehndi", title: "Mehndi inspiration", description: null, eventId: null, published: true },
        { id: "haldi", title: "Haldi inspiration", description: null, eventId: null, published: false },
      ], photos: [], events: [], uploadsEnabled: false, publicSlug: null,
    } }) }));
    const user = userEvent.setup();
    render(<GalleryWorkspace workspaceId="workspace-1" />);
    const filter = await screen.findByRole("combobox", { name: "Album" });
    expect(screen.getByRole("heading", { name: "Mehndi inspiration" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Haldi inspiration" })).toBeInTheDocument();
    await user.selectOptions(filter, "mehndi");
    expect(screen.queryByRole("heading", { name: "Haldi inspiration" })).not.toBeInTheDocument();
    await user.selectOptions(filter, "");
    expect(screen.getByRole("heading", { name: "Haldi inspiration" })).toBeInTheDocument();
  });
});
