---
status: proposed
date: 2026-12-06
---

# Use Redis Response Caching and Database Uniqueness for Order Creation Idempotency

## Context and Problem Statement

An order creation request may be repeated after a timeout, a lost response, or an accidental resubmission. Without an operation identifier, each request creates a new order and deducts stock again, even when the client intended to place only one order.

Transactions and atomic stock updates preserve consistency within each attempt, but do not identify repeated requests after a successful commit. Order creation therefore needs a durable way to recognize the same operation and avoid repeating its business effects.

Redis can reduce the cost of serving repeated requests, but cache expiration, eviction, and unavailability must not remove the database guarantee against duplicate orders.

## Decision Drivers

- Prevent duplicate orders and repeated stock deductions for the same operation.
- Support client retries after an uncertain response.
- Reduce application and database work for repeated successful requests.
- Preserve duplicate prevention when Redis is unavailable or an entry expires.
- Keep order creation, stock deductions, and movements transactionally consistent.
- Limit the initial implementation to order creation while tests validate the behavior.

## Considered Options

- No explicit idempotency mechanism.
- Redis-only idempotency.
- Database-only idempotency.
- Redis response caching backed by a unique database key.

## Decision Outcome

Chosen option: **Redis response caching backed by a unique database key**, using a client-provided **Idempotency-Key** to identify an order creation operation.

The initial scope is **POST /v1/orders**. Clients must reuse the same key when retrying the same operation and use a new key for a new order, even when its items are identical.

### Request Identification

- Require an `Idempotency-Key` header containing a nonblank string of at most 255 characters; reject a missing or invalid header with `400 Bad Request`.
- Apply the HTTP behavior through the `@Idempotent()` decorator and its interceptor.
- Pass the key to the order creation use case and persist it with the order.
- Treat keys as globally unique across orders in the current database. No customer or tenant scope is implemented.

### Redis Response Cache

- Look up `idempotency:<HTTP method>:<request path>:<idempotency key>` before executing the controller.
- On a cache hit, return the stored response body without executing the order creation use case.
- On a cache miss or a cache read failure, continue to the use case and its database lookup.
- Cache successful response bodies for **86,400 seconds (24 hours)**. Error responses are not cached by this interceptor.
- Log cache read and write failures and allow the database-backed flow to proceed. A cache write failure after order creation must not turn the committed operation into an application failure.

Redis is an optimization for replaying successful responses. It is not a distributed lock or the authority for deciding whether an order has already been created.

### Database Guarantee

- Store the key in `orders.idempotency_key`, a required `VARCHAR(255)` column with a unique constraint.
- Within the order creation transaction, look up an existing order by key before deducting stock.
- If found, return that order without creating another order or applying additional stock movements.
- Otherwise, create the order and its stock effects in the shared transaction described alongside ADR 002.
- Rely on the unique constraint as the final safeguard when concurrent requests both miss the initial lookup. A transaction that fails to persist a duplicate key must roll back its stock changes and movements.

The database lookup runs whenever the cache does not supply a response, including normal cache misses. Database key retention follows the lifetime of the order record; the 24-hour cache TTL does not expire the database key.

### Current Boundaries and Validation Status

This decision records the selected architecture and the current implementation boundaries. Validation is still in progress:

- Reusing a key with a different payload is not currently detected through a payload fingerprint or comparison. Clients must not reuse a key for a different operation.
- The unique constraint prevents two orders from committing with the same key, but concurrent requests are not serialized by Redis. The current flow does not explicitly recover from a unique-key conflict by returning the winning order; consistent client-facing behavior remains to be validated.
- A cached response preserves the body captured when it was stored. A database lookup reconstructs the response from the current order, which may have changed after cancellation. Identical response replay across these paths is not currently guaranteed.
- The interceptor stores the response body, rather than an entire HTTP response including status and headers. Order creation currently uses the endpoint's `201` status.
- Stock adjustment endpoints, product creation, and order cancellation are outside this initial mechanism's scope.

### Consequences

- Good, because sequential retries can return an existing order without repeating stock deductions.
- Good, because cache hits avoid executing the order creation workflow and its database lookup.
- Good, because database uniqueness remains effective after cache expiration or Redis failure.
- Good, because the key and order are persisted together with the transactional stock effects.
- Bad, because Redis introduces additional infrastructure, configuration, and failure handling.
- Bad, because cache failures can add latency before database fallback and repeated requests still require database work on a cache miss.
- Bad, because concurrent cache misses can execute work that is later rolled back after a uniqueness conflict.
- Bad, because payload reuse validation and consistent response replay require further contract decisions and testing.
- Bad, because the current global key scope and retention policy must be revisited if customer isolation, tenancy, or order deletion is introduced.

### Confirmation

The decision must be validated through automated unit, integration, and end-to-end tests covering:

- Rejection of missing, blank, repeated-header, and overlength keys.
- Sequential requests with the same key and payload returning the same order with one stock deduction and one corresponding set of movements.
- Cache hits bypassing order creation and replaying the cached body.
- Cache misses and expired entries resolving an existing order through the database.
- Redis read and write failures preserving successful database-backed order creation and duplicate prevention.
- Concurrent requests with the same key committing only one order, including with Redis unavailable, without duplicate committed stock effects.
- Defined client-facing behavior when a concurrent request encounters a unique-key conflict or insufficient stock before the winning order becomes visible.
- Transaction rollback leaving no order, stock deduction, or movement committed for a failed attempt, allowing a subsequent retry.
- Different keys allowing distinct orders with identical payloads.
- An explicit contract for the same key with a different payload.
- Response behavior after the original order is canceled, both with a cache hit and with database fallback.

## Pros and Cons of the Options

### No Explicit Idempotency Mechanism

Treats every order creation request as a new operation.

- Good, because no additional request contract or infrastructure is required.
- Bad, because retries after successful commits can create duplicate orders and stock deductions.

### Redis-Only Idempotency

Uses Redis as the sole record of previously processed operations.

- Good, because repeated requests can be resolved without querying PostgreSQL.
- Bad, because expiration, eviction, or cache loss removes the operation record.
- Bad, because a cache lookup alone does not coordinate concurrent requests or commit atomically with PostgreSQL changes.

### Database-Only Idempotency

Persists an operation key with a unique constraint and resolves repetitions through PostgreSQL.

- Good, because duplicate prevention shares the order's durable storage and transaction boundary.
- Good, because Redis is not required.
- Bad, because every repeated request requires application execution and database access.
- Bad, because returning the current order does not necessarily replay the original response body.

### Redis Response Caching Backed by a Unique Database Key

Combines cached successful responses with a durable order key and database uniqueness.

- Good, because repeated requests can use a fast cache path while PostgreSQL enforces uniqueness.
- Good, because cache misses and failures retain a database-backed recovery path.
- Bad, because cache state and database state have different retention and response semantics.
- Bad, because the combination still requires explicit handling of concurrent conflicts and key reuse with different payloads.

## More Information

- [RFC 9110 - Idempotent Methods](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)
- [ADR 001 - Modular Monolith](001-modular-monolith.md)
- [ADR 002 - Stock Concurrency Control](002-stock-concurrency-control.md)
