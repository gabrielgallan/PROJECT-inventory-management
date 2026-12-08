---
status: proposed
date: 2026-12-02
---

# Use Atomic Conditional Updates for Stock Concurrency Control

## Context and Problem Statement

The Inventory module must maintain stock consistency under concurrent operations, preventing negative quantities, lost updates, and overselling.

Multiple concurrent requests may attempt to modify the same stock record. A concurrency control strategy is required to preserve data integrity while minimizing unnecessary conflicts and database operations.

## Decision Drivers

- Data integrity and consistency.
- Prevention of negative stock and overselling.
- Support for high-contention scenarios.
- Minimal database round trips.
- Transactional consistency between stock, stock movements, and orders.
- Implementation simplicity.

## Considered Options

- Optimistic Locking.
- Pessimistic Locking.
- Atomic Conditional Update.

## Decision Outcome

Chosen option: **Atomic Conditional Update**, because stock mutations can be expressed as atomic database operations without relying on previously retrieved entity versions.

Stock deductions must be performed using a conditional update that verifies sufficient quantity and decrements the current value within a single SQL statement.

Additional safeguards:

- Domain validation for movement quantities.
- Database check constraint preventing negative stock.
- Shared database transactions for stock mutations, stock movements, and related order operations.

### Consequences

- Good, because unnecessary version conflicts are avoided.
- Good, because fewer database round trips are required.
- Good, because concurrent operations can succeed while sufficient stock remains available.
- Good, because a version field is not required.
- Bad, because persistence operations become more specialized.
- Bad, because concurrent writes to the same record still introduce row-level contention.
- Bad, because more complex business invariants may require additional concurrency control mechanisms.

### Confirmation

The decision must be validated through automated end-to-end tests covering:

- Two concurrent orders competing for one available unit.
- One hundred concurrent orders competing for ten available units.
- Prevention of negative stock quantities.
- Transaction rollback after stock movement persistence failure.
- Transaction rollback when an order contains insufficient stock.
- Concurrent order cancellation without duplicate stock restoration.

## Pros and Cons of the Options

### Optimistic Locking

Uses a version field to detect concurrent modifications during persistence.

- Good, because it provides a generic concurrency control mechanism.
- Good, because explicit locks are not required during the initial read.
- Bad, because high contention may generate frequent version conflicts.
- Bad, because retries introduce additional database operations.

### Pessimistic Locking

Acquires explicit row-level locks before reading and modifying stock.

- Good, because it provides a protected read-modify-write sequence.
- Good, because it supports more complex business operations.
- Bad, because locks may be held for longer periods.
- Bad, because it introduces additional lock management and deadlock risks.

### Atomic Conditional Update

Combines stock availability validation and quantity mutation into a single database statement.

- Good, because the condition and mutation are executed atomically.
- Good, because no version-based retry is required.
- Good, because it is suitable for high-contention stock mutations.
- Bad, because it is less generic than version-based concurrency control.
- Bad, because its implementation relies on database concurrency semantics.

## More Information

- [PostgreSQL — Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [PostgreSQL — Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [Prisma — Transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)
