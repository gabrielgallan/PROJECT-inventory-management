# Inventory Management System

A NestJS API for managing products, stock, and orders. This learning project explores how to prevent overselling and keep orders, stock balances, and movement history consistent when requests overlap or fail.

# Technologies

<p>
  <img src="https://devicons.io/devicons/icons/nodejs-icon.svg" width="25" align="middle"/>
  &nbsp;&nbsp;
  <img src="https://devicons.io/devicons/icons/typescript-icon.svg" width="25" align="middle"/>
  &nbsp;&nbsp;
  <img src="https://devicons.io/devicons/icons/nestjs.svg" width="25" align="middle"/>
  &nbsp;&nbsp;
   <img src="https://devicons.io/devicons/icons/vitest.svg" width="25" align="middle"/>
  &nbsp;&nbsp;
  <img src="https://devicons.io/devicons/icons/postgresql.svg" width="25" align="middle"/>
  &nbsp;&nbsp;
  <img src="https://devicons.io/devicons/icons/redis-icon.svg" width="25" align="middle"/>
  &nbsp;&nbsp;
  <img src="https://devicons.io/devicons/icons/docker-icon.svg" width="25" align="middle"/>
  &nbsp;&nbsp;
</p>

- **API:** Node.js, TypeScript, NestJS, Swagger
- **Persistence:** PostgreSQL, Redis
- **Testing & tooling:** Vitest, Docker, GitHub Actions

# Architecture

A **modular monolith** deployed as one application, decomposed by **business capability**. Each module follows layers inspired by Clean Architecture: `domain` holds business rules and repository contracts; `application` coordinates use cases; `infrastructure` implements persistence; `presentation` handles HTTP. Orders coordinates with Products and Inventory through their exported services, without using their Prisma repositories directly.

| Module        | Responsibility                                                                        |
| ------------- | ------------------------------------------------------------------------------------- |
| **Products**  | Manages the product catalog, pricing, and commercial availability.                    |
| **Inventory** | Owns stock balances, stock changes, and movement history.                             |
| **Orders**    | Creates, retrieves, and cancels orders; coordinates stock deductions and restoration. |

```text
src/
  common/           # Shared application abstractions and utilities
    domain/         # Shared domain abstractions
    types/          # Shared type definitions
    application/    # Shared application abstractions
  config/           # Application configuration
  infrastructure/   # Shared infrastructure implementations
    cache/          # Cache access and management
    database/       # Database access and transaction management
    env/            # Environment variable validation
    http/           # Shared HTTP infrastructure
      idempotency/  # Idempotency header validation and response caching
  modules/          # Business capabilities
    products/       # Product module
    inventory/      # Inventory module
    orders/         # Orders module
  app.module.ts     # Root application module
  main.ts           # Application entry point
prisma/             # Database schema and migrations
docker/             # Containerized environments
  Dockerfile        # Multi-stage build for the production API image
  compose.yml       # PostgreSQL and Redis for local development
  compose.test.yml  # Separate PostgreSQL and Redis instances for E2E tests
test/               # Automated testings
  e2e/              # End-to-end test suites
  unit/             # Unit testing mocks
docs/               # Project documentations
  adr/              # Architecture decision records
  requirements.md   # Project FRs, NFRs, BRs and Business requirements
```

## Module Structure

Each module follows a layered structure inspired by **Clean Architecture**, separating business rules, application logic, infrastructure implementations, and external interfaces.

```text
module/
  domain/           # Entities, value objects and respositories contracts
  application/      # Use cases and services contracts
  infrastructure/   # Repository implementations and technical adapters
  presentation/     # HTTP controllers, Presenters, DTOs and request validation
  *.module.ts       # Dependency injection and module configuration
```

# Technical Decisions & Patterns

## Atomic Conditional Update

- **Problem:** Two orders can compete for the last unit.
- **Decision:** Check available quantity and decrement it in the same database operation.
- **What the project demonstrates:** One request returns `201`, the other `409`. The balance is zero, and the only deduction references the winning order.

## Unit of Work + Transaction Context

- **Problem:** A multi-item order can fail after stock was already deducted.
- **Decision:** Share the Prisma transaction across the order, stock changes, and movements.
- **What the project demonstrates:** If one item has insufficient stock, prior deductions and movements roll back and no order is saved.

## Idempotency

- **Problem:** Retried requests can create duplicate orders and deduct stock again.
- **Decision:** Require an `Idempotency-Key` and apply two levels of protection: Redis caches successful response bodies for 24 hours; on cache misses or failures, the use case checks the persisted key before changing stock. Database uniqueness and the shared transaction prevent duplicate committed orders and stock effects.
- **What the project demonstrates:** Sequential retries with the same key return the same order through cache and database paths, without repeating stock deductions or movements. See [ADR 003](docs/adr/003-order-creation-idempotency.md) for details and current limitations.

## Bounded Retry

- **Problem:** A database write conflict or deadlock can abort a transaction.
- **Decision:** Rerun the outer transaction on Prisma `P2034`, with exponential backoff and jitter, up to three total attempts.
- **What the project demonstrates:** Business errors such as insufficient stock are not retried.

## Repository Pattern

- **Problem:** Business rules need tests that do not depend on a database.
- **Decision:** Use repository contracts with Prisma adapters in the application and in-memory implementations in unit tests.
- **What the project demonstrates:** Unit tests cover business behavior; HTTP E2Es exercise persistence and transactional behavior against PostgreSQL.

# Getting Started

### Prerequisities

- Docker and Docker compose
- Node.js 26
- pnpm 12

```bash
# 1. Install dependencies
pnpm install --frozen-lockfile

# 2. Start Docker services
pnpm docker:up

# 3. Configure environment variables
cp .env.example .env

# 4. Generate the Prisma Client
pnpm db:generate

# 5. Apply database migrations
pnpm db:prod

# 6. Start the development server
pnpm start:dev
```

Ensure that the environment variables in `.env` match the Docker Compose configuration.

#### API Documentation

Access the **Scalar API Reference** at `http://localhost:<PORT>/reference` to explore the OpenAPI specification and interactively test API endpoints.

## Running Tests

```bash
# 1. Configure the test environment
cp .env.example .env.test

# 2. Start Docker test services
pnpm docker-test:up

# 3. Run unit tests
pnpm test:unit

# 4. Run end-to-end tests
pnpm test:e2e
```

Ensure that the environment variables in `.env.test` match the `compose.test.yml` configuration. PostgreSQL for tests is using port `5433` and Redis is `6380`

See the [API design](docs/requirements.md), the [modular monolith ADR](docs/adr/001-modular-monolith.md), and the [stock concurrency ADR](docs/adr/002-stock-concurrency-control.md) for requirements and trade-offs.
