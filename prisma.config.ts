import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Use a direct connection for schema changes when a provider offers one.
    // Keep `prisma generate` usable before credentials are configured. Database
    // commands still require a real URL in .env.local.
    url: process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim() || "postgresql://postgres:postgres@localhost:5432/wedora?schema=public",
  },
});
