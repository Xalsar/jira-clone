# Agent Guide

pnpm monorepo (`apps/*`, `packages/*`). `apps/BE/` is Hono + `@hono/zod-openapi` + Prisma 6;
`apps/FE/` is Next.js 16 + shadcn/ui (Tailwind v4, Base UI primitives) and uses SWR for client-side
data fetching. An orval-generated SWR client from the committed `apps/BE/openapi.json` lives in
`apps/FE/src/lib/api/generated/`.

## Setup & commands

- `.nvmrc` pins Node 24 (`nvm use`); pnpm version is enforced via `packageManager`.
- Copy `apps/BE/.env.example` to `apps/BE/.env` first — `dev`/`start` use tsx `--env-file=.env` and crash without it.
  Local compose URL: `postgresql://jira:devpass@localhost:5432/jira`
- `pnpm be:db:up` / `be:db:down` — Postgres 17 in podman (container `jira-pg`, port 5432). Required before migrate/dev.
- `pnpm be:migrate` — `prisma migrate dev` (runs generate internally). `pnpm be:generate` — Prisma client codegen only.
- `pnpm be:seed` — idempotently seed sample tickets across Todo, In Progress, and Done.
- `pnpm be:openapi` — regenerate the committed `apps/BE/openapi.json` directly from the Hono OpenAPI app.
- `pnpm be:api-client` — regenerate the FE SWR client (`apps/FE/src/lib/api/generated/`) from that spec via
  orval (config: `apps/BE/orval.config.ts`; hand-written fetcher: `apps/FE/src/lib/api/fetcher.ts`).
- `pnpm dev` — BE + FE dev servers in parallel (still needs Postgres up and `apps/BE/.env` first; Ctrl+C stops both).
- `pnpm be:dev` / `fe:dev` — run one side only (`fe:dev`: Next.js dev server, no env file needed).
- Tests run with Vitest (`pnpm test`) — see [Testing](#testing) below. Also verify changes with `pnpm build`
  (BE: tsc strict; FE: `next build`, includes typecheck). FE has `lint` (eslint) / `typecheck` scripts;
  run via `pnpm --filter FE <script>`.
- `pnpm typecheck` — type-check every package, tests included (BE, FE). Per side: `be:typecheck` /
  `fe:typecheck`. Builds don't type-check test files, so run this too.

## Testing

- `pnpm test` — run all tests once (BE + FE). `pnpm test:watch` — watch mode.
  `pnpm test:coverage` — v8 coverage, enforced against thresholds (statements/lines/functions 95,
  branches 90). `pnpm test:be` / `pnpm test:fe` — run one side only.
- Config lives in `vitest.config.mts` (root workspace, `projects: [apps/BE, apps/FE]`) plus per-app
  `vitest.config.ts`. Tests are co-located as `*.test.ts(x)` and import `describe`/`it`/`expect`/`vi`
  from `vitest` explicitly — globals are **off**.
- BE: unit tests mock `lib/prisma.js`; integration tests call Hono's `app.request(...)` directly against
  the exported `app` (`apps/BE/src/app.ts`) with `lib/prisma.js` mocked — **no database is required**.
  `apps/BE/src/server.ts` only starts the HTTP server.
- BE test files are excluded from the build (`tsconfig.json`) but type-checked by `pnpm be:typecheck`
  (`tsconfig.test.json`).
- FE is the inverse: `tsconfig.json` includes tests (editor + `pnpm --filter FE typecheck`), while
  `next build` uses `tsconfig.build.json` (via `typescript.tsconfigPath`), which excludes them.
- FE: `jsdom` + Testing Library. `apps/FE/vitest.setup.ts` imports jest-dom and registers
  `afterEach(cleanup)` (required because globals are off). The generated client and shadcn primitives
  are mocked / excluded from coverage.
- Coverage counts first-party code only (`coverage.include`/`exclude` in `vitest.config.mts`).

## Gotchas

- Run the Prisma CLI through workspace scripts only (`pnpm be:migrate`, `pnpm be:generate`, or
  `pnpm --filter BE exec prisma ...`). Never `npx`/`pnpm dlx prisma`: it fetches v7, whose schema
  validator rejects this repo's v6-style datasource url. `.vscode/settings.json` pins the IDE extension
  to 6 for the same reason.
- For a named migration use `pnpm be:migrate:name <name>` (wraps `prisma migrate dev --name`). Don't
  use `pnpm be:migrate -- --name <name>`.
- API contract shapes live in `apps/BE/src/schemas/` and `createRoute(...)` definitions in
  `apps/BE/src/routes/`. After any contract change run `pnpm be:openapi`, then `pnpm be:api-client` to
  regenerate the FE SWR client. Generated files are committed and lint/prettier ignored — don't edit
  them by hand.

## Conventions

- ESM + NodeNext module resolution in `apps/BE`: relative imports of local TS files need explicit `.js` extensions.
- `apps/BE` tsconfig enables `noUncheckedIndexedAccess`: indexed access returns `T | undefined`.
- Follow `fe-structure-preferences` and `component-layout` when creating, refactoring, or reviewing React components and hooks.

## Before committing or pushing

- **Always run `pnpm format` first** (`prettier --write .`). Format before `git add`.
- Run the app(s)' checks after formatting: BE `pnpm be:build` + `pnpm be:typecheck`; FE
  `pnpm --filter FE typecheck` and `pnpm --filter FE lint`; plus `pnpm test`. See `format-before-commit`.
