import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

/** Atomically consume a shared bucket. Identities are stored only as keyed hashes. */
export async function takeRateLimit(scope: string, identity: string, max: number, windowSeconds: number) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Rate limit secret is not configured.");
  const digest = createHmac("sha256", secret).update(`${scope}\0${identity}`).digest("hex");
  const key = `wedora:${scope}:${digest}`;
  const now = BigInt(Date.now());
  const cutoff = now - BigInt(windowSeconds * 1000);
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "rateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rateLimit"."lastRequest" <= ${cutoff} THEN 1 ELSE "rateLimit"."count" + 1 END,
      "lastRequest" = ${now}
    WHERE "rateLimit"."lastRequest" <= ${cutoff} OR "rateLimit"."count" < ${max}
    RETURNING "count"
  `;
  return rows.length > 0;
}
