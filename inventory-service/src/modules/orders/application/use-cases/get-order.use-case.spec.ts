import { randomUUID } from 'node:crypto'
import { ResourceNotFoundError } from '../../../../common/core/errors/resource-not-found.error.js'
import { OrderEntity, OrderStatus } from '../../domain/entities/order.entity.js'
import { OrderItemEntity } from '../../domain/entities/order-item.entity.js'
import { InMemoryOrdersRepository } from '../../infrastructure/repositories/in-memory.orders.repository.js'
import { GetOrderUseCase } from './get-order.use-case.js'

describe('[USE CASE] Get order', () => {
	let repository: InMemoryOrdersRepository
	let sut: GetOrderUseCase

	beforeEach(() => {
		repository = new InMemoryOrdersRepository()
		sut = new GetOrderUseCase(repository)
	})

	it.each([OrderStatus.CONFIRMED, OrderStatus.CANCELED])(
		'should retrieve a %s order with its items',
		async (status) => {
			const item = OrderItemEntity.create({
				productId: 'product-1',
				quantity: 2,
				unitPrice: 1_000,
			})
			const order = OrderEntity.create({
				idempotencyKey: randomUUID(),
				items: [item],
			})
			if (status === OrderStatus.CANCELED) order.cancel()
			await repository.create(order)
			await repository.create(
				OrderEntity.create({ idempotencyKey: randomUUID(), items: [item] }),
			)

			const result = await sut.execute({ orderId: order.id })

			expect(result.order).toBe(order)
			expect(result.order.status).toBe(status)
			expect(result.order.total).toBe(2_000)
			expect(result.order.items).toEqual([item])
		},
	)

	it('should reject a missing order', async () => {
		await expect(sut.execute({ orderId: 'missing-order' })).rejects.toThrow(
			ResourceNotFoundError,
		)
	})
})
