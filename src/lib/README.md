# Shared library boundaries

- `config/` — validated application configuration.
- `constants/` — stable cross-domain constants only.
- `utils/` — small domain-neutral utilities.
- `validations/` — shared validation primitives; domain schemas belong with their module.
- `auth.ts` and `prisma.ts` — future server-side integration points, currently comments only.
