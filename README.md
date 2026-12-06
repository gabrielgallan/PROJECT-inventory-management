# Inventory Management System

A NestJS API for managing products, stock, and orders. This learning project explores how to prevent overselling and keep orders, stock balances, and movement history consistent when requests overlap or fail.

## Tech Stack

- **API:** TypeScript, NestJS, Zod, OpenAPI/Scalar
- **Persistence:** PostgreSQL and Prisma
- **Testing & tooling:** Vitest, Supertest, Docker Compose, Biome, GitHub Actions

## Architecture

A **modular monolith** deployed as one application, decomposed by **business capability**. Each module follows layers inspired by Clean Architecture: `domain` holds business rules and repository contracts; `application` coordinates use cases; `infrastructure` implements persistence; `presentation` handles HTTP. Orders coordinates with Products and Inventory through their exported services, without using their Prisma repositories directly.

| Module | Responsibility |
| --- | --- |
| **Products** | Manages the product catalog, pricing, and commercial availability. |
| **Inventory** | Owns stock balances, stock changes, and movement history. |
| **Orders** | Creates, retrieves, and cancels orders; coordinates stock deductions and restoration. |

```text
src/
  modules/          # products, inventory, orders
  infrastructure/   # shared database and transaction support
prisma/             # schema and migrations
test/e2e/           # HTTP scenarios backed by PostgreSQL
docs/adr/           # architecture decision records
```

## Technical Decisions & Patterns

| Problem | Decision | What the project demonstrates |
| --- | --- | --- |
| Two orders can compete for the last unit. | **Atomic Conditional Update:** check available quantity and decrement it in the same database operation. | One request returns `201`, the other `409`. The balance is zero, and the only deduction references the winning order. |
| A multi-item order can fail after stock was already deducted. | **Unit of Work + Transaction Context:** share the Prisma transaction across the order, stock changes, and movements. | If one item has insufficient stock, prior deductions and movements roll back and no order is saved. |
| A database write conflict or deadlock can abort a transaction. | **Bounded Retry:** rerun the outer transaction on Prisma `P2034`, with exponential backoff and jitter, up to three total attempts. | Business errors such as insufficient stock are not retried. |
| Business rules need tests that do not depend on a database. | **Repository Pattern:** use repository contracts with Prisma adapters in the application and in-memory implementations in unit tests. | Unit tests cover business behavior; HTTP E2Es exercise persistence and transactional behavior against PostgreSQL. |

## Quickstart & Testing

Use Node.js 26, pnpm 12, and Docker Compose, matching CI. From a fresh checkout:

```bash
pnpm install --frozen-lockfile
test -f .env || cp .env.example .env
docker compose -f docker/compose.yml up -d --wait
pnpm db:generate
pnpm db:prod
pnpm start:dev
```

Open the [Scalar API reference](http://localhost:3000/reference). From another terminal, run the unit suite and reproduce the [last-unit scenario](test/e2e/place-order.e2e-spec.ts):

```bash
pnpm test:unit
pnpm docker-test:up
NODE_ENV=test DATABASE_URL='postgresql://docker:docker@localhost:5433/ims' \
  pnpm test:e2e test/e2e/place-order.e2e-spec.ts -t 'should allow only one order for the last unit'
```

**E2E tests truncate application tables.** Keep them on the dedicated test database at port `5433`, not the development database at `5432`. Remove the file and test-name filters to run the full E2E suite.

See the [MVP and API design](docs/requirements.md), the [modular monolith ADR](docs/adr/001-modular-monolith.md), and the [stock concurrency ADR](docs/adr/002-stock-concurrency-control.md) for requirements and trade-offs.
