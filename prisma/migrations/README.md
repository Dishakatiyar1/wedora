# Prisma migrations

`202612110001_init` creates the Better Auth persistence tables and the initial wedding workspace, membership, and invitation tables. Apply it to a configured PostgreSQL database with `npm run db:migrate -- --name init` during development or `npm run db:deploy` in a deployment environment.
