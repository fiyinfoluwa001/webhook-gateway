# Scaffold notes

## What was created

- Express app with one route, `GET /health`, and one smoke test for it.
- Environment validation (`src/config.ts`), a lazy Postgres pool (`src/db.ts`) and a Redis connection factory (`src/redis.ts`). None of them connects on import.
- One empty migration in `migrations/`.
- Docker Compose for Postgres 16 and Redis 7, with healthchecks and named volumes.
- CI workflow, lint, format and TypeScript config, and the document templates.

## Exact versions

| Package           | Version  |
| ----------------- | -------- |
| bullmq            | 6.7.15   |
| express           | 5.3.0    |
| ioredis           | 6.2.0    |
| node-pg-migrate   | 9.0.1    |
| pg                | 8.23.1   |
| zod               | 4.6.7    |
| @eslint/js        | 10.0.1   |
| @types/express    | 5.0.6    |
| @types/node       | 20.19.43 |
| @types/pg         | 8.23.1   |
| @types/supertest  | 7.2.1    |
| eslint            | 10.17.0  |
| prettier          | 3.10.3   |
| supertest         | 7.3.2    |
| tsx               | 4.23.16  |
| typescript        | 6.0.3    |
| typescript-eslint | 8.76.0   |
| vitest            | 4.1.12   |

Verified with Node 20.20.2.

## Choices made

- **Vitest 4, not 5:** Vitest 5.1.2 does not support Node 20.
- **TypeScript 6.0, not 7:** typescript-eslint 8.76.0 requires TypeScript below 6.1.
- **@types/node 20:** matches the Node version instead of the latest types.
- **ES modules:** local imports end in `.js`, even in TypeScript files.
- **No dotenv:** `dev`, `migrate:up` and `migrate:down` read `.env` with Node's built-in env file flags. `npm start` does not read `.env`; set the variables in the shell.
- **Minimum Node 20.20.2:** the version on which the optional env file flag was tested.
- **Config is validated when `loadConfig()` is called,** so tests can import the app without any environment variables.
- **`maxRetriesPerRequest: null` in `src/redis.ts`:** BullMQ workers require it. Commands wait while Redis is down instead of failing, so reconsider it for code that should fail fast.
- **Compose ports are bound to 127.0.0.1,** so the databases are not reachable from the network.
- **Two tsconfig files:** `tsconfig.json` checks source, tests and migrations; `tsconfig.build.json` builds only `src`.

## Verification

All run locally and passed: `npm install`, `docker compose up -d` (both services healthy), `lint`, `typecheck`, `test`, `build`, `migrate:up`, `migrate:down`, `docker compose down`.

`migrate:up` creates node-pg-migrate's own tracking table, `pgmigrations`. It is the only table, and it stays after `migrate:down`.

## Not done

- No schema, event or endpoint routes, queue, worker, retry, signing or rate limiting code.
- The CI workflow has not been run, because nothing was pushed.
- No test uses Postgres or Redis yet, although CI starts both.
- CI does not run migrations; they were not in the requested steps.

## Open questions

- Node 20 reached end of life in April 2026. Move to a newer LTS? That would also allow Vitest 5.
- `npm run migrate:create` generates functions with a `pgm` parameter. ESLint reports it as unused until it is used or removed. Keep that rule for migrations?
