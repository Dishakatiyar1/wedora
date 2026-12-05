# Domain modules

Each module owns its domain rules and may add components, types, validation schemas, services, data access, and API helpers as implementation begins. Route handlers in `src/app/api/` will stay thin and call module services after parsing, authentication, and authorization. Do not access Prisma from frontend components.
