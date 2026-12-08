import { ResourceNotFoundError } from '../../../../common/application/errors/resource-not-found.error.js'
import type { PaginationParams } from '../../../../common/application/types/pagination.js'
import type { OrderEntity } from '../../domain/entities/order.entity.js'
import type { IOrdersRepository } from '../../domain/repositories/orders.repository.js'

export class InMemoryOrdersRepository implements IOrdersRepository {
	public items: OrderEntity[] = []

	async create(order: OrderEntity) {
		this.items.push(order)

		return order
	}

	async findOneById(orderId: string) {
		const order = this.items.find((item) => item.id === orderId)

		return order ?? null
	}

	async findOneByIdempotencyKey(
		idempotencyKey: string,
	): Promise<OrderEntity | null> {
		const order = this.items.find(
			(item) => item.idempotencyKey === idempotencyKey,
		)

		return order ?? null
	}

	async cancel(order: OrderEntity): Promise<void> {
		const storedOrder = this.items.find((item) => item.id === order.id)

		if (!storedOrder) {
			throw new ResourceNotFoundError()
		}

		storedOrder.cancel()
	}

	async findMany({ page, limit }: PaginationParams) {
		const offset = (page - 1) * limit

		return [...this.items]
			.sort(
				(left, right) =>
					left.createdAt.getTime() - right.createdAt.getTime() ||
					left.id.localeCompare(right.id),
			)
			.slice(offset, offset + limit)
	}
}
