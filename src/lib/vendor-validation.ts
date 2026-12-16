import { parseMoney } from "@/lib/planning-validation";
import { vendorCategories, vendorStatuses } from "@/lib/vendor-options";

const categories = new Set<string>(vendorCategories.map((item) => item.value));
const statuses = new Set<string>(vendorStatuses.map((item) => item.value));

export function parseVendorWrite(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "Vendor details are required." } as const;
  const body = value as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  if (!name || name.length > 140) return { error: "Enter a vendor name up to 140 characters." } as const;
  if (typeof body.category !== "string" || !categories.has(body.category)) return { error: "Choose a valid vendor category." } as const;
  if (typeof body.status !== "string" || !statuses.has(body.status)) return { error: "Choose a valid booking status." } as const;
  if (typeof body.favorite !== "boolean") return { error: "Choose whether to mark this vendor as a favourite." } as const;
  const data: Record<string, unknown> = { name, category: body.category, status: body.status, favorite: body.favorite };
  for (const [field, max] of Object.entries({ city: 120, description: 2000, contactEmail: 254, phone: 32, website: 500, portfolioUrl: 500, notes: 2000 })) {
    const text = typeof body[field] === "string" ? body[field].trim() : "";
    if (text.length > max) return { error: `${field} is too long.` } as const;
    if (field === "contactEmail" && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return { error: "Enter a valid contact email." } as const;
    if ((field === "website" || field === "portfolioUrl") && text) {
      try { const url = new URL(text); if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error(); }
      catch { return { error: "Website and portfolio links must be valid http or https URLs." } as const; }
    }
    data[field] = text || null;
  }
  for (const field of ["quotedPrice", "finalPrice"] as const) {
    const parsed = parseMoney(body[field], field === "quotedPrice" ? "Quoted price" : "Final price");
    if (parsed.error) return { error: parsed.error } as const;
    data[field] = parsed.value ?? null;
  }
  return { data } as const;
}
