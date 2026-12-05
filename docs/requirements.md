# Inventory Management System — MVP

## Overview

A product, inventory, and order management system focused on data integrity, operational consistency, and concurrency control.

The system provides product catalog management, stock level control, stock movement tracking, and order processing, ensuring data consistency even under concurrent operations.

The system follows the **Decompose by Business Capability** approach, organizing its modules around distinct business capabilities and their respective responsibilities.

## Business Modules

| Module    | Responsibility                                          |
| --------- | ------------------------------------------------------- |
| Products  | Product catalog management and commercial availability. |
| Inventory | Stock management and movement history.                  |
| Orders    | Order creation, retrieval, and cancellation.            |

## 1. Products

Responsible for managing the product catalog and its commercial information.

### Data Model

**Product**

| Field       | Description                   |
| ----------- | ----------------------------- |
| id          | Unique identifier.            |
| sku         | Unique product code.          |
| name        | Product name.                 |
| description | Optional product description. |
| price       | Unit price in cents.          |
| isActive    | Commercial availability.      |
| createdAt   | Creation timestamp.           |
| updatedAt   | Last update timestamp.        |

### Functional Requirements

- [x] **FR-01 — CreateProduct:** register a new product.
- [x] **FR-02 — UpdateProduct:** update product commercial information.
- [x] **FR-03 — ActivateProduct:** enable product commercial availability.
- [x] **FR-04 — DeactivateProduct:** disable product commercial availability.
- [x] **FR-05 — GetProduct:** retrieve product details.
- [x] **FR-06 — ListProducts:** list products with pagination and filtering support.

### Business Rules

- **BR-01:** every product must have a valid, mandatory, and unique SKU.
- **BR-02:** the price must be a non-negative integer represented in cents.
- **BR-03:** every product must be registered with an associated stock record, initially set to zero.
- **BR-04:** product registration and stock initialization must either complete successfully together or be rolled back in case of failure.
- **BR-05:** inactive products cannot be sold.
- **BR-06:** products must be preserved to maintain the integrity of order history.
- **BR-07:** concurrent product registrations must not result in duplicate SKUs.

## 2. Inventory

Responsible for managing available product quantities and maintaining a history of stock inflows and outflows.

### Data Model

**Stock**

| Field     | Description                                  |
| --------- | -------------------------------------------- |
| id        | Unique identifier.                           |
| productId | Unique identifier of the associated product. |
| quantity  | Available stock quantity.                    |
| createdAt | Creation timestamp.                          |
| updatedAt | Last update timestamp.                       |

**StockMovement**

| Field     | Description                                  |
| --------- | -------------------------------------------- |
| id        | Unique identifier.                           |
| stockId   | Identifier of the associated stock.          |
| orderId   | Optional identifier of the associated order. |
| type      | Stock movement type.                         |
| quantity  | Quantity moved.                              |
| reason    | Optional reason for the movement.            |
| createdAt | Movement timestamp.                          |

**StockMovementType**

| Type           | Description                                      |
| -------------- | ------------------------------------------------ |
| STOCK_IN       | Manual stock inflow.                             |
| STOCK_OUT      | Manual stock outflow.                            |
| ORDER_PLACED   | Stock outflow resulting fr-om order creation.    |
| ORDER_CANCELED | Stock inflow resulting fr-om order cancellation. |

### Functional Requirements

- [x] **FR-07 — IncreaseStock:** register the inflow of one or more product units.
- [x] **FR-08 — DecreaseStock:** register the manual outflow of one or more product units.
- [x] **FR-09 — GetStock:** retrieve the stock level of a product.
- [x] **FR-10 — ListStocks:** list product stock levels with pagination support and identification of associated products.
- [x] **FR-11 — ListStockMovements:** retrieve a product's stock movement history with pagination support.

### Business Rules

- **BR-08:** every product must have exactly one associated stock record.
- **BR-09:** the available stock quantity must be a non-negative integer.
- **BR-10:** the quantity of a stock movement must be a positive integer.
- **BR-11:** a stock outflow can only be performed when sufficient stock is available.
- **BR-12:** concurrent operations must not result in negative stock quantities, lost updates, or outflows exceeding the available quantity.
- **BR-13:** every stock quantity change must generate a corresponding stock movement.
- **BR-14:** stock quantity changes and their corresponding movements must either complete successfully together or be rolled back in case of failure.
- **BR-15:** stock movements cannot be modified or deleted through regular system operations.
- **BR-16:** commercially inactive products may still undergo manual stock movements.
- **BR-17:** manual stock movements can only be registered as `STOCK_IN` or `STOCK_OUT`.
- **BR-18:** order-related stock movements must reference their corresponding order.

## 3. Orders

Responsible for order creation, retrieval, and cancellation, including their corresponding stock adjustments.

### Data Model

**Order**

| Field      | Description                              |
| ---------- | ---------------------------------------- |
| id         | Unique identifier.                       |
| status     | Current order status.                    |
| total      | Total order amount in cents.             |
| items      | Items associated with the order.         |
| createdAt  | Creation timestamp.                      |
| updatedAt  | Last update timestamp.                   |
| canceledAt | Cancellation timestamp, when applicable. |

**OrderItem**

| Field     | Description                                  |
| --------- | -------------------------------------------- |
| id        | Unique identifier.                           |
| orderId   | Identifier of the associated order.          |
| productId | Identifier of the associated product.        |
| quantity  | Purchased quantity.                          |
| unitPrice | Unit price in cents at the time of purchase. |

**OrderStatus**

| Status    | Description                          |
| --------- | ------------------------------------ |
| CONFIRMED | Order registered and stock deducted. |
| CANCELED  | Order canceled and stock restored.   |

### Functional Requirements

- [x] **FR-12 — CreateOrder:** register an order and deduct the stock of its associated products.
- [x] **FR-13 — CancelOrder:** cancel an order and restore the corresponding stock quantities.
- [x] **FR-14 — GetOrder:** retrieve order details and associated items.
- [x] **FR-15 — ListOrders:** list orders with pagination and filtering support.

### Business Rules

- **BR-19:** every order must contain at least one item.
- **BR-20:** the quantity of each order item must be a positive integer.
- **BR-21:** only active products can be included in new orders.
- **BR-22:** all products included in an order must have sufficient stock.
- **BR-23:** the unit price of each order item must correspond to the product price at the time of purchase.
- **BR-24:** subsequent product price changes must not affect the value of existing orders.
- **BR-25:** the total order amount must equal the sum of each item's unit price multiplied by its quantity.
- **BR-26:** new orders must be registered with the `CONFIRMED` status.
- **BR-27:** order creation, all associated stock deductions, and their corresponding stock movements must either complete successfully together or be rolled back in case of failure.
- **BR-28:** only confirmed orders can be canceled.
- **BR-29:** order cancellation must fully restore the originally deducted stock quantities.
- **BR-30:** order cancellation, stock restoration, and their corresponding stock movements must either complete successfully together or be rolled back in case of failure.
- **BR-31:** an order must not restore stock more than once, including under concurrent operations.
- **BR-32:** canceled orders cannot be confirmed again.

## 4. API Design

| Method | Endpoint                             | Requirement | Success |
| ------ | ------------------------------------ | ----------- | ------- |
| POST   | `/v1/products`                       | FR-01       | 201     |
| PATCH  | `/v1/products/:productId`            | FR-02       | 204     |
| PATCH  | `/v1/products/:productId/activate`   | FR-03       | 204     |
| PATCH  | `/v1/products/:productId/deactivate` | FR-04       | 204     |
| GET    | `/v1/products/:productId`            | FR-05       | 200     |
| GET    | `/v1/products`                       | FR-06       | 200     |
| ------ | ---------------------------------    | ----------- | ------- |
| POST   | `/v1/stocks/:productId/increase`     | FR-07       | 204     |
| POST   | `/v1/stocks/:productId/decrease`     | FR-08       | 204     |
| GET    | `/v1/stocks/:productId`              | FR-09       | 200     |
| GET    | `/v1/stocks`                         | FR-10       | 200     |
| GET    | `/v1/stocks/:productId/movements`    | FR-11       | 200     |
| ------ | ----------------------------         | ----------- | ------- |
| POST   | `/v1/orders`                         | FR-12       | 201     |
| PATCH  | `/v1/orders/:orderId/cancel`         | FR-13       | 204     |
| GET    | `/v1/orders/:orderId`                | FR-14       | 200     |
| GET    | `/v1/orders`                         | FR-15       | 200     |

#### Create Order Request

Order creation requires a collection of items.

| Field             | Type          | Required |
| ----------------- | ------------- | -------- |
| items             | array         | Yes      |
| items[].productId | string (uuid) | Yes      |
| items[].quantity  | integer       | Yes      |

Unit prices and the total order amount must be determined by the system, not by the API consumer.

## 5. Non-Functional Requirements

- **NFR--01 — Data Integrity:** the system must preserve data integrity and relationships between resources.
- **NFR--02 — Atomicity:** composite business operations must not result in partially persisted changes.
- **NFR--03 — Concurrency Safety:** concurrent operations must preserve business invariants.
- **NFR--04 — Traceability:** stock quantity changes must be traceable through the stock movement history.
- **NFR--05 — Testability:** functional requirements and business rules must be verifiable through automated tests.
- **NFR--06 — Modularity:** modules must preserve their respective responsibilities and business boundaries.

## 6. ADRs (Architecture Decision Records)

- ADR-001 - Adopt **Modular Monolith Architecture** decomposed by Business Capability
- ADR-002 - Use **Atomic Conditional Update** for stock concurrency control

## 7. Recommended Test Scenarios

### Products

- [ ] Prevent duplicate SKUs under concurrent registrations.
- [ ] Roll back product creation if stock initialization fails.
- [ ] Prevent duplicate stock records during product registration.

### Inventory

- [ ] Execute two concurrent outflows against one available unit.
- [ ] Execute 100 concurrent outflows against 10 available units.
- [ ] Prevent lost updates during concurrent stock inflows.
- [ ] Preserve stock consistency during concurrent inflows and outflows.
- [ ] Roll back stock changes if movement registration fails.
- [ ] Prevent movement registration for failed stock operations.
- [ ] Ensure stock quantity matches its movement history.

### Orders

- [ ] Prevent overselling during concurrent order creation.
- [ ] Roll back order creation if any item has insufficient stock.
- [ ] Roll back stock deductions if order persistence fails.
- [ ] Prevent duplicate stock restoration during concurrent cancellations.
- [ ] Roll back order cancellation if stock restoration fails.
- [ ] Preserve order prices after product price changes.
- [ ] Ensure order-related movements reference their respective orders.

### Transactional Resilience

- [ ] Retry transactions after transient failures.
- [ ] Respect the maximum retry attempts.
- [ ] Prevent retries for non-retryable errors.
- [ ] Prevent duplicate records and movements during retries.
- [ ] Validate Exponential Backoff and Jitter behavior.
- [ ] Preserve atomicity across nested transactional operations.
