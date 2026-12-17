import { expect, test } from "@playwright/test";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { Pool } from "pg";
import sharp from "sharp";

test("verified accounts can plan a wedding and access follows membership", async ({ page, browser }) => {
  // The config rejects nonlocal databases; repeat the guard before writing fixtures.
  const url = process.env.WEDORA_TEST_DATABASE_URL;
  if (!url) throw new Error("A disposable test database is required.");
  const parsed = new URL(url);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname) || !parsed.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(parsed.protocol)) throw new Error("Refusing to write outside a local test database.");
  const db = new Pool({ connectionString: url });
  const ids = [randomUUID(), randomUUID()];
  const emails = ids.map((id) => `${id}@example.test`);
  const password = randomBytes(24).toString("base64url");
  let workspaceId: string | undefined;
  const other = await browser.newContext({ baseURL: "http://127.0.0.1:3102" });
  try {
    const hash = await hashPassword(password);
    for (let i = 0; i < ids.length; i++) {
      await db.query('INSERT INTO "user" ("id", "name", "email", "emailVerified", "updatedAt") VALUES ($1, $2, $3, true, now())', [ids[i], `Test Planner ${i + 1}`, emails[i]]);
      await db.query('INSERT INTO "account" ("id", "accountId", "providerId", "userId", "password", "updatedAt") VALUES ($1, $2, \'credential\', $2, $3, now())', [randomUUID(), ids[i], hash]);
    }
    workspaceId = randomUUID();
    const adminId = randomUUID();
    await db.query('INSERT INTO "WeddingWorkspace" ("id", "name", "updatedAt") VALUES ($1, $2, now())', [workspaceId, "Integration Wedding"]);
    await db.query('INSERT INTO "Membership" ("id", "workspaceId", "userId", "role") VALUES ($1, $2, $3, \'ADMIN\')', [adminId, workspaceId, ids[0]]);

    await page.goto("/sign-in");
    await page.getByLabel("Email address").fill(emails[0]);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/weddings/${workspaceId}$`));

    const origin = "http://127.0.0.1:3102";
    const login = await other.request.post("/api/auth/sign-in/email", { headers: { Origin: origin }, data: { email: emails[1], password } });
    expect(login.ok()).toBeTruthy();
    const root = `/api/v1/workspaces/${workspaceId}`;
    expect((await other.request.get(`${root}/guests`)).status()).toBe(404);
    expect((await page.request.delete(`${root}/members/${adminId}`)).status()).toBe(409);

    const guest = await page.request.post(`${root}/guests`, { data: { fullName: "Test Guest", partySize: 2 } });
    expect(guest.status()).toBe(201);
    const guestId = (await guest.json()).data.id as string;
    const guestToken = randomBytes(32).toString("base64url");
    await db.query('INSERT INTO "GuestInvitationToken" ("id", "guestId", "tokenHash", "expiresAt") VALUES ($1, $2, $3, $4)', [randomUUID(), guestId, createHash("sha256").update(guestToken).digest("hex"), new Date(Date.now() + 60_000)]);
    const rsvp = await other.request.put(`/api/v1/guest-access/${guestToken}/rsvp`, { data: { status: "ACCEPTED", additionalGuestCount: 1 } });
    expect(rsvp.status()).toBe(200);
    const event = await page.request.post(`${root}/events`, { data: { name: "Ceremony", startsAt: "2027-02-16T05:00:00Z" } });
    expect(event.status()).toBe(201);
    expect((await event.json()).data.guestCount).toBe(1);
    expect((await page.request.patch(`${root}/budget`, { data: { budgetLimit: "100000.00" } })).status()).toBe(200);
    expect((await page.request.post(`${root}/tasks`, { data: { title: "Book venue", status: "PENDING", priority: "HIGH" } })).status()).toBe(201);
    expect((await page.request.post(`${root}/expenses`, { data: { title: "Venue", category: "VENUE", paymentStatus: "PENDING", amountPaid: "0", estimatedAmount: "25000" } })).status()).toBe(201);
    expect((await page.request.post(`${root}/vendors`, { data: { name: "Test Venue", category: "VENUE", status: "BOOKED", favorite: false } })).status()).toBe(201);

    const draft = await page.request.get(`${root}/website`);
    expect(draft.status()).toBe(200);
    const slug = (await draft.json()).data.slug as string;
    expect((await other.request.get(`/api/v1/public/weddings/${slug}`)).status()).toBe(404);
    const publication = await page.request.post(`${root}/website/publication`, { data: { action: "publish" } });
    expect(publication.status()).toBe(200);
    const publicPage = await other.request.get(`/api/v1/public/weddings/${slug}`);
    expect(publicPage.status()).toBe(200);
    expect(JSON.stringify(await publicPage.json())).not.toContain("Test Guest");

    expect((await page.request.post(`${root}/gallery`, { data: { title: "Ceremony", published: true } })).status()).toBe(200);
    const gallery = await page.request.get(`${root}/gallery`);
    const albumId = (await gallery.json()).data.albums[0].id as string;
    const image = await sharp({ create: { width: 16, height: 16, channels: 3, background: "#aabbcc" } }).png().toBuffer();
    const upload = await page.request.post(`${root}/gallery/photos`, { multipart: { albumId, caption: "Ceremony", photo: { name: "test.png", mimeType: "image/png", buffer: image } } });
    expect(upload.status()).toBe(201);
    const photoId = (await upload.json()).data.id as string;
    expect((await other.request.get(`/api/v1/public/weddings/${slug}/gallery/${photoId}`)).status()).toBe(200);
    expect((await page.request.post(`${root}/website/publication`, { data: { action: "unpublish" } })).status()).toBe(200);
    expect((await other.request.get(`/api/v1/public/weddings/${slug}`)).status()).toBe(404);

    const token = randomBytes(32).toString("base64url");
    await db.query('INSERT INTO "WorkspaceInvitation" ("id", "workspaceId", "email", "role", "tokenHash", "expiresAt", "invitedById") VALUES ($1, $2, $3, \'MANAGER\', $4, $5, $6)', [randomUUID(), workspaceId, emails[1], createHash("sha256").update(token).digest("hex"), new Date(Date.now() + 60_000), ids[0]]);
    const accept = await other.request.post("/api/v1/invitations/accept", { data: { token } });
    expect(accept.status()).toBe(200);
    expect((await other.request.get(`${root}/guests`)).status()).toBe(200);
    const manager = await db.query<{ id: string }>('SELECT "id" FROM "Membership" WHERE "workspaceId" = $1 AND "userId" = $2', [workspaceId, ids[1]]);
    expect((await page.request.delete(`${root}/members/${manager.rows[0].id}`)).status()).toBe(204);
    expect((await other.request.get(`${root}/guests`)).status()).toBe(404);
  } finally {
    await other.close();
    try {
      if (workspaceId) await db.query('DELETE FROM "WeddingWorkspace" WHERE "id" = $1', [workspaceId]);
      await db.query('DELETE FROM "user" WHERE "id" = ANY($1::text[])', [ids]);
    } finally { await db.end(); }
  }
});

test("concurrent password reset requests share the database limit", async ({ request }) => {
  const url = process.env.WEDORA_TEST_DATABASE_URL;
  if (!url) throw new Error("A disposable test database is required.");
  const parsed = new URL(url);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname) || !parsed.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(parsed.protocol)) throw new Error("Refusing to write outside a local test database.");
  const db = new Pool({ connectionString: url });
  const email = `${randomUUID()}@example.test`;
  const clientIp = `192.0.2.${randomBytes(1)[0]}`;
  const digest = createHmac("sha256", "local-integration-only-secret-not-for-production").update(`reset-email\0${email}`).digest("hex");
  try {
    const responses = await Promise.all(Array.from({ length: 4 }, () => request.post("/api/auth/password-reset/request", {
      headers: { Origin: "http://127.0.0.1:3102", "x-forwarded-for": clientIp }, data: { email },
    })));
    expect(responses.map((response) => response.status())).toEqual([200, 200, 200, 200]);
    const bucket = await db.query<{ count: number }>('SELECT "count" FROM "rateLimit" WHERE "key" = $1', [`wedora:reset-email:${digest}`]);
    expect(bucket.rows[0]?.count).toBe(3);
  } finally { await db.end(); }
});
