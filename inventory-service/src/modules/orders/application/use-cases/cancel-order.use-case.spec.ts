import { randomUUID } from 'node:crypto'
import { MockUnitOfWork } from '../../../../../test/unit/mocks/mock.unit-of-work.js'
import { ResourceNotFoundError } from '../../../../common/core/errors/resource-not-found.error.js'
import type { IUnitOfWork } from '../../../../common/core/unit-of-work.js'
import { InvalidQuantityInputError } from '../../../inventory/application/errors/invalid-quantity-input.error.js'
import { StockService } from '../../../inventory/application/services/stock.service.js'
import { StockEntity } from '../../../inventory/domain/entities/stock.entity.js'
import { StockMovementType } from '../../../inventory/domain/entities/stock-movement.entity.js'
import { InMemoryStockRepository } from '../../../inventory/infrastructure/repositories/in-memory/in-memory.stock.repository.js'
import { InMemoryStockMovementRepository } from '../../../inventory/infrastructure/repositories/in-memory/in-memory.stock-movement.repository.js'
import { OrderEntity, OrderStatus } from '../../domain/entities/order.entity.js'
import { OrderItemEntity } from '../../domain/entities/order-item.entity.js'
import { OrderAlreadyCanceledError } from '../../domain/errors/order-already-canceled.error.js'
import { InMemoryOrdersRepository } from '../../infrastructure/repositories/in-memory.orders.repository.js'
import { CancelOrderUseCase } from './cancel-order.use-case.js'

let unitOfWork: IUnitOfWork
let stockRepository: InMemoryStockRepository
let stockMovementRepository: InMemoryStockMovementRepository
let ordersRepository: InMemoryOrdersRepository
let sut: CancelOrderUseCase

describe('[USE CASE] Cancel order', () => {
	beforeEach(() => {
		unitOfWork = new MockUnitOfWork()
		stockRepository = new InMemoryStockRepository()
		stockMovementRepository = new InMemoryStockMovementRepository()
		ordersRepository = new InMemoryOrdersRepository()

		const stockService = new StockService(
			stockRepository,
			stockMovementRepository,
			unitOfWork,
		)
		sut = new CancelOrderUseCase(stockService, ordersRepository, unitOfWork)
	})

	async function createOrderWithStock({ quantity = 2 } = {}) {
		const stock = StockEntity.create({ productId: 'product-1', quantity: 8 })
		await stockRepository.create(stock)
		const order = OrderEntity.create({
			idempotencyKey: randomUUID(),
			items: [
				OrderItemEntity.create({
					productId: stock.productId,
					quantity,
					unitPrice: 1_000,
				}),
			],
			createdAt: new Date('2026-01-01'),
			updatedAt: new Date('2026-01-01'),
		})
		await ordersRepository.create(order)

		return { order, stock }
	}

	it('should cancel an order and restore every item with the cancellation reason', async () => {
		const stock = StockEntity.create({ productId: 'product-1', quantity: 8 })
		const secondStock = StockEntity.create({
			productId: 'product-2',
			quantity: 0,
		})
		await stockRepository.create(stock)
		await stockRepository.create(secondStock)
		const order = OrderEntity.create({
			idempotencyKey: randomUUID(),
			items: [
				OrderItemEntity.create({
					productId: stock.productId,
					quantity: 2,
					unitPrice: 1_000,
				}),
				OrderItemEntity.create({
					productId: secondStock.productId,
					quantity: 3,
					unitPrice: 500,
				}),
			],
			createdAt: new Date('2026-01-01'),
			updatedAt: new Date('2026-01-01'),
		})
		await ordersRepository.create(order)
		const total = order.total
		const createdAt = order.createdAt
		const updatedAt = order.updatedAt

		await expect(
			sut.execute({
				orderId: order.id,
				reason: 'Customer requested cancellation',
			}),
		).resolves.toBeUndefined()

		const storedOrder = await ordersRepository.findOneById(order.id)
		expect(storedOrder?.status).toBe(OrderStatus.CANCELED)
		expect(storedOrder?.canceledAt).toEqual(expect.any(Date))
		expect(storedOrder?.updatedAt).toEqual(storedOrder?.canceledAt)
		expect(storedOrder?.updatedAt.getTime()).toBeGreaterThan(
			updatedAt.getTime(),
		)
		expect(storedOrder?.createdAt).toEqual(createdAt)
		expect(storedOrder?.total).toBe(total)
		expect(storedOrder?.items).toHaveLength(2)
		expect(ordersRepository.items).toHaveLength(1)
		expect(stock.quantity).toBe(10)
		expect(secondStock.quantity).toBe(3)
		expect(stockMovementRepository.items).toHaveLength(2)
		expect(stockMovementRepository.items[0]).toMatchObject({
			stockId: stock.id,
			quantity: 2,
			type: StockMovementType.ORDER_CANCELED,
			orderId: order.id,
			reason: 'Customer requested cancellation',
		})
		expect(stockMovementRepository.items[1]).toMatchObject({
			stockId: secondStock.id,
			quantity: 3,
			type: StockMovementType.ORDER_CANCELED,
			orderId: order.id,
			reason: 'Customer requested cancellation',
		})
	})

	it('should cancel an order without a reason', async () => {
		const { order, stock } = await createOrderWithStock()

		await sut.execute({ orderId: order.id })

		expect(order.status).toBe(OrderStatus.CANCELED)
		expect(stock.quantity).toBe(10)
		expect(stockMovementRepository.items).toHaveLength(1)
		expect(stockMovementRepository.items[0].reason).toBeNull()
	})

	it('should reject a missing order', async () => {
		const { order, stock } = await createOrderWithStock()

		await expect(sut.execute({ orderId: 'missing-order' })).rejects.toThrow(
			ResourceNotFoundError,
		)

		expect(order.status).toBe(OrderStatus.CONFIRMED)
		expect(stock.quantity).toBe(8)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it('should reject an already canceled order without restoring stock again', async () => {
		const { order, stock } = await createOrderWithStock()
		await sut.execute({ orderId: order.id })
		const canceledAt = order.canceledAt

		await expect(sut.execute({ orderId: order.id })).rejects.toThrow(
			OrderAlreadyCanceledError,
		)

		expect(order.canceledAt).toBe(canceledAt)
		expect(order.updatedAt).toBe(canceledAt)
		expect(stock.quantity).toBe(10)
		expect(stockMovementRepository.items).toHaveLength(1)
	})

	it('should restore stock only once for concurrent in-memory cancellations', async () => {
		const { order, stock } = await createOrderWithStock()

		const results = await Promise.allSettled([
			sut.execute({ orderId: order.id }),
			sut.execute({ orderId: order.id }),
		])

		expect(
			results.filter((result) => result.status === 'fulfilled'),
		).toHaveLength(1)
		const rejected = results.filter((result) => result.status === 'rejected')
		expect(rejected).toHaveLength(1)
		expect(rejected[0].reason).toBeInstanceOf(OrderAlreadyCanceledError)
		expect(stock.quantity).toBe(10)
		expect(stockMovementRepository.items).toHaveLength(1)
	})

	it('should propagate an error when an item has no stock record', async () => {
		const { order } = await createOrderWithStock()
		stockRepository.items = []

		await expect(sut.execute({ orderId: order.id })).rejects.toThrow(
			ResourceNotFoundError,
		)

		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it.each([0, -1, 1.5])(
		'should reject an invalid item quantity %s',
		async (quantity) => {
			const { order, stock } = await createOrderWithStock({ quantity })

			await expect(sut.execute({ orderId: order.id })).rejects.toThrow(
				InvalidQuantityInputError,
			)

			expect(stock.quantity).toBe(8)
			expect(stockMovementRepository.items).toHaveLength(0)
		},
	)

	it('should propagate a cancellation persistence failure before restoring stock', async () => {
		const { order, stock } = await createOrderWithStock()
		const error = new Error('Order cancellation persistence failed')
		vi.spyOn(ordersRepository, 'cancel').mockRejectedValueOnce(error)

		await expect(sut.execute({ orderId: order.id })).rejects.toBe(error)

		expect(order.status).toBe(OrderStatus.CONFIRMED)
		expect(stock.quantity).toBe(8)
		expect(stockMovementRepository.items).toHaveLength(0)
	})

	it('should propagate a stock movement persistence failure', async () => {
		const { order } = await createOrderWithStock()
		const error = new Error('Stock movement persistence failed')
		vi.spyOn(stockMovementRepository, 'create').mockRejectedValueOnce(error)

		await expect(sut.execute({ orderId: order.id })).rejects.toBe(error)

		expect(stockMovementRepository.items).toHaveLength(0)
	})
})
