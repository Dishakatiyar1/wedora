export function parseAnnouncement(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "Announcement details are required." } as const;
  const data = value as Record<string, unknown>;
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";
  if (!title || title.length > 120 || !body || body.length > 2000 || typeof data.visible !== "boolean") return { error: "Enter a title, message and visibility for the announcement." } as const;
  return { data: { title, body, visible: data.visible } } as const;
}
