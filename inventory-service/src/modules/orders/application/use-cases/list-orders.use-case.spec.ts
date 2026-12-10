import { randomUUID } from 'node:crypto'
import { OrderEntity } from '../../domain/entities/order.entity.js'
import { OrderItemEntity } from '../../domain/entities/order-item.entity.js'
import { InMemoryOrdersRepository } from '../../infrastructure/repositories/in-memory.orders.repository.js'
import { ListOrdersUseCase } from './list-orders.use-case.js'

describe('[USE CASE] List orders', () => {
	let repository: InMemoryOrdersRepository
	let sut: ListOrdersUseCase

	beforeEach(() => {
		repository = new InMemoryOrdersRepository()
		sut = new ListOrdersUseCase(repository)
	})

	it('should paginate all statuses in stable creation order without changing stored order', async () => {
		for (const [id, createdAt] of [
			['04', 2],
			['03', 1],
			['01', 0],
			['02', 1],
		] as const) {
			const order = OrderEntity.create(
				{
					idempotencyKey: randomUUID(),
					items: [
						OrderItemEntity.create({
							productId: `product-${id}`,
							quantity: 2,
							unitPrice: 1_000,
						}),
					],
					createdAt: new Date(createdAt),
				},
				id,
			)
			if (id === '02') order.cancel()
			await repository.create(order)
		}

		const first = await sut.execute({ pagination: { page: 1, limit: 3 } })
		const second = await sut.execute({ pagination: { page: 2, limit: 3 } })
		const third = await sut.execute({ pagination: { page: 3, limit: 3 } })

		expect(first.orders.map(({ id }) => id)).toEqual(['01', '02', '03'])
		expect(second.orders.map(({ id }) => id)).toEqual(['04'])
		expect(third.orders).toEqual([])
		expect(first.orders[0].items[0]).toMatchObject({
			productId: 'product-01',
			quantity: 2,
			unitPrice: 1_000,
		})
		expect(repository.items.map(({ id }) => id)).toEqual([
			'04',
			'03',
			'01',
			'02',
		])
	})

	it('should return an empty list when no orders exist', async () => {
		await expect(
			sut.execute({ pagination: { page: 1, limit: 10 } }),
		).resolves.toEqual({ orders: [] })
	})

	it.each([
		{ page: 0, limit: 10 },
		{ page: -1, limit: 10 },
		{ page: 1.5, limit: 10 },
		{ page: 1, limit: 0 },
		{ page: 1, limit: -1 },
		{ page: 1, limit: 1.5 },
		{ page: Number.NaN, limit: 10 },
		{ page: 1, limit: Number.POSITIVE_INFINITY },
		{ page: Number.MAX_SAFE_INTEGER + 1, limit: 10 },
	])('should reject invalid pagination %j', async (pagination) => {
		const findManySpy = vi.spyOn(repository, 'findMany')

		await expect(sut.execute({ pagination })).rejects.toThrow(RangeError)

		expect(findManySpy).not.toHaveBeenCalled()
	})
})
