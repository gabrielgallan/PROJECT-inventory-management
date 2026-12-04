---
status: accepted
date: 2026-12-04
---

# Use a Modular Monolith Decomposed by Business Capability

## Context and Problem Statement

The system manages product catalogs, inventory, and orders. These business capabilities must evolve with clear boundaries while keeping development, deployment, and operations simple.

A future migration to microservices may become necessary. The current architecture should preserve that option by limiting coupling between capabilities without introducing distributed system complexity before it is needed.

## Decision Drivers

- Cohesive modules aligned with business responsibilities.
- High module autonomy and explicit public boundaries.
- Separation of business rules from technical concerns.
- Independent testing of business rules and use cases.
- Simple deployment and operations at the current stage.
- Easier future extraction of modules into microservices.

## Considered Options

- Monolith organized by global technical layers.
- Modular Monolith decomposed by business capability.
- Microservices.

## Decision Outcome

Chosen option: **Modular Monolith**, applying **Decompose by Business Capability** to module boundaries and **Clean Architecture Layers** within each module.

The system runs as a single application and deployment unit. Modules are organized around business capabilities rather than global technical layers:

- **Products:** product catalog management and commercial availability.
- **Inventory:** stock management and movement history.
- **Orders:** order creation, retrieval, and cancellation.

Each module owns its business logic and contains its own layers:

- **domain:** entities, value objects, business rules, and repository abstractions.
- **application:** use cases, orchestration, and dedicated public Services for other modules.
- **infrastructure:** persistence implementations, mappers, and integrations with technical resources.
- **presentation:** controllers, request DTOs, and response presentation.

Dependencies point inward: application depends on domain, while infrastructure and presentation depend on the inner-layer contracts they use. Domain rules remain independent of persistence, transport, and presentation concerns.

Modules must remain highly autonomous. Shared technical infrastructure and minimal common abstractions are allowed, but must not become a shared location for module-specific business logic. Autonomy does not imply separate processes, databases, or deployments at this stage.

All interactions between modules must go through a **dedicated public Service** exposed by the providing module in its application layer. These Services define the module's public contract and expose only the operations and data required by consumers. Consumers must not bypass this boundary to access another module's repositories, persistence, or internal use cases directly.

Communication currently uses local, in-process Service calls. Keeping these calls behind explicit public boundaries provides a replacement point for remote communication if a module is later extracted into a microservice.

Extraction is facilitated, not automatic. A future migration must still address data ownership and separation, shared transactions, network latency, and partial failures. Shared database transactions used today, including those described in ADR 002, must be reconsidered when participating modules become separate services.

### Consequences

- Good, because business responsibilities have explicit, cohesive boundaries.
- Good, because each module can evolve and test its business logic with limited knowledge of other modules.
- Good, because a single deployment avoids distributed communication and operational overhead today.
- Good, because dedicated public Services concentrate integration points for possible future extraction.
- Bad, because module boundaries require discipline to prevent accidental coupling.
- Bad, because modules still share a runtime and deployment lifecycle.
- Bad, because shared infrastructure and transactions create dependencies that must be addressed before extraction.
- Bad, because remote communication will require additional failure handling and consistency decisions.

### Confirmation

The decision must be validated through architectural review and automated tests covering:

- Modules aligned with Products, Inventory, and Orders business capabilities.
- Module-local domain, application, infrastructure, and presentation responsibilities.
- Inward dependency direction and domain independence from persistence and presentation.
- Cross-module interactions using only the providing module's dedicated public Service.
- Unit tests for business rules and use cases using test doubles for external dependencies.
- Integration and end-to-end tests for workflows involving multiple modules through their public boundaries.

## Pros and Cons of the Options

### Monolith Organized by Global Technical Layers

Groups code across business capabilities into shared technical layers within one application.

- Good, because the initial structure and deployment are simple.
- Good, because technical conventions are easy to centralize.
- Bad, because business changes span shared layers and capability boundaries are less explicit.
- Bad, because extracting a capability may require untangling dependencies across the application.

### Modular Monolith Decomposed by Business Capability

Groups each business capability into a module with its own internal layers and a dedicated public Service boundary, while retaining a single deployment.

- Good, because business capabilities remain cohesive and their integrations are explicit.
- Good, because internal implementation can evolve behind the module's public contract.
- Good, because it supports gradual extraction while keeping current operations simple.
- Bad, because a single runtime does not enforce isolation between modules automatically.
- Bad, because independent deployment and scaling require later extraction.

### Microservices

Deploys business capabilities as separate services communicating over a network.

- Good, because services can be deployed and scaled independently.
- Good, because process boundaries provide runtime isolation.
- Bad, because network failures and distributed consistency increase implementation complexity.
- Bad, because deployment, observability, and operations require more infrastructure from the outset.

## More Information

- [Milan Jovanovic — Modular Monolith Architecture](https://www.milanjovanovic.tech/modular-monolith-architecture)
- [Microservices.io — Decompose by Business Capability](https://microservices.io/patterns/decomposition/decompose-by-business-capability.html)
- [Robert C. Martin — The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [ADR 002 — Stock Concurrency Control](002-stock-concurrency-control.md)
