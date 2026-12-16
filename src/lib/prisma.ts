import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;

function normalizeSslMode(connectionString: string) {
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
  if (sslMode === "prefer" || sslMode === "require" || sslMode === "verify-ca") {
    // pg-connection-string currently treats these as verify-full. Make that
    // behavior explicit so its upcoming major version cannot weaken it.
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}

if (!databaseUrl || databaseUrl.includes("USER:PASSWORD")) {
  throw new Error("DATABASE_URL is required. Add it to .env.local before starting Wedora.");
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const adapter = new PrismaPg({ connectionString: normalizeSslMode(databaseUrl!) });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
